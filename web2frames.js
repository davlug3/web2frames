#!/usr/bin/env node

import puppeteer from 'puppeteer';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import cliProgress from 'cli-progress';
import { program } from 'commander';

const CPU_CORES = os.cpus().length;

const DEFAULTS = {
    width: 1920,
    height: 1080,
    fps: 30,
    duration: 10,
    outputDir: './outputs',
    renderConcurrency: Math.max(1, CPU_CORES - 1),
    encodeConcurrency: Math.max(1, Math.floor(CPU_CORES / 2)),
    transparent: false,
    ffmpegFlags: '-c:v prores_ks -profile:v 4 -bits_per_mb 8000'
};

const DEFAULT_INPUT_FILES = ['./web2frames.ini', './web2frames.txt'];

const encodeQueue = [];
let activeEncoders = 0;
let renderingFinished = false;

const multibar = new cliProgress.MultiBar({
    clearOnComplete: false,
    hideCursor: true,
    format: '{name} |{bar}| {percentage}% | {value}/{total} frames'
}, cliProgress.Presets.shades_classic);

function parseConfig(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));

    const jobs = [];
    let globalSettings = { ...DEFAULTS };
    let currentJob = null;

    for (let line of lines) {
        const sectionMatch = line.match(/^\[(.+)\]$/);
        if (sectionMatch) {
            if (currentJob) jobs.push(currentJob);
            currentJob = {
                ...globalSettings,
                name: sectionMatch[1].replace(/[^a-z0-9_-]/gi, '_')
            };
            continue;
        }

        if (line.includes('=')) {
            const [key, ...rest] = line.split('=');
            const k = key.trim().toLowerCase();
            const rawV = rest.join('=').trim();
            const v = rawV === 'true' ? true : rawV === 'false' ? false : (isNaN(rawV) ? rawV : Number(rawV));

            if (currentJob) {
                currentJob[k] = v;
            } else {
                globalSettings[k] = v;
            }
        }
    }
    if (currentJob) jobs.push(currentJob);
    return jobs.filter(j => j.url);
}

function encodeFrames(job, globalOpts) {
    return new Promise((resolve, reject) => {
        const pixFmt = job.transparent ? 'yuva444p10le' : 'yuv422p10le';
        const customFlags = job.ffmpegFlags.split(' ');

        const ffmpegArgs = [
            '-y',
            '-framerate', String(job.fps),
            '-i', path.join(job.framesDir, 'frame_%06d.png'),
            ...customFlags,
            '-pix_fmt', pixFmt,
            job.outputFile
        ];

        const ffmpeg = spawn('ffmpeg', ffmpegArgs);
        ffmpeg.on('close', code => {
            if (code !== 0) return reject(new Error(`FFmpeg error ${code}`));
            if (globalOpts.cleanup) fs.rmSync(job.framesDir, { recursive: true, force: true });
            resolve();
        });
    });
}

async function processEncodeQueue(concurrency, globalOpts) {
    return new Promise(resolve => {
        const check = async () => {
            while (activeEncoders < concurrency && encodeQueue.length > 0) {
                const job = encodeQueue.shift();
                activeEncoders++;
                encodeFrames(job, globalOpts)
                    .catch(err => process.stderr.write(`\n❌ [${job.name}] Encode Fail: ${err.message}\n`))
                    .finally(() => activeEncoders--);
            }
            if (renderingFinished && encodeQueue.length === 0 && activeEncoders === 0) resolve();
            else setTimeout(check, 200);
        };
        check();
    });
}

async function recordUrl(job, outputDir) {
    const totalFrames = job.fps * job.duration;
    const bar = multibar.create(totalFrames, 0, { name: job.name.substring(0, 25).padEnd(25) });
    const framesDir = path.join(outputDir, `${job.name}_frames`);
    const outputFile = path.join(outputDir, `${job.name}.mov`);

    fs.mkdirSync(framesDir, { recursive: true });

    let browser;
    try {
        browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars']
        });

        const page = await browser.newPage();
        await page.setViewport({ width: job.width, height: job.height });
        await page.goto(job.url, { waitUntil: 'networkidle2', timeout: 60000 });

        if (job.transparent) {
            await page.evaluate(() => {
                document.body.style.background = 'transparent';
                document.documentElement.style.background = 'transparent';
            });
        }

        for (let i = 0; i < totalFrames; i++) {
            const filePath = path.join(framesDir, `frame_${String(i).padStart(6, '0')}.png`);
            await page.screenshot({ path: filePath, type: 'png', omitBackground: job.transparent });
            await page.evaluate(() => { if (typeof window.nextFrame === 'function') window.nextFrame(); });
            bar.update(i + 1);
        }

        encodeQueue.push({ ...job, framesDir, outputFile });
    } catch (err) {
        process.stderr.write(`\n❌ [${job.name}] Render Fail: ${err.message}\n`);
    } finally {
        if (browser) await browser.close();
    }
}

program
    .option('-i, --input <file>', 'Input config file')
    .option('-o, --output <dir>', 'Output directory', DEFAULTS.outputDir)
    .option('--cleanup', 'Auto-delete frames after encoding', false)
    .option('--render-concurrency <number>', 'Parallel browsers (defaults to CPU cores - 1)', parseInt)
    .option('--encode-concurrency <number>', 'Parallel ffmpeg tasks (defaults to CPU cores / 2)', parseInt)
    .parse(process.argv);

(async () => {
    const opts = program.opts();
    const inputFile = opts.input || (() => {
        for (const f of DEFAULT_INPUT_FILES) if (fs.existsSync(f)) return f;
    })();

    if (!inputFile) {
        console.error('Error: No config file found.');
        process.exit(1);
    }

    const jobs = parseConfig(inputFile);
    const renderLimit = opts.renderConcurrency || DEFAULTS.renderConcurrency;
    const encodeLimit = opts.encodeConcurrency || DEFAULTS.encodeConcurrency;

    fs.mkdirSync(opts.output, { recursive: true });

    console.log(`System Cores: ${CPU_CORES}`);
    console.log(`Jobs: ${jobs.length} | Render Concurrency: ${renderLimit} | Encode Concurrency: ${encodeLimit}\n`);

    const renderManager = async () => {
        const pool = new Set();
        for (const job of jobs) {
            if (pool.size >= renderLimit) await Promise.race(pool);
            const p = recordUrl(job, opts.output);
            pool.add(p);
            p.finally(() => pool.delete(p));
        }
        await Promise.all(pool);
        renderingFinished = true;
    };

    await Promise.all([renderManager(), processEncodeQueue(encodeLimit, opts)]);

    multibar.stop();
    console.log('\n\nDone.');
})();
