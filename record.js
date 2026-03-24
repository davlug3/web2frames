#!/usr/bin/env node
import puppeteer from 'puppeteer';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { program } from 'commander';
import cliProgress from 'cli-progress';

const DEFAULTS = {
    width: 1920,
    height: 1080,
    fps: 30,
    duration: 10,
    codec: 'prores',
    concurrency: Math.max(1, os.cpus().length - 1),
    outputDir: './outputs'
};

const DEFAULT_INPUT_FILES = ['./web2frames.ini', './web2frames.txt'];

function parseIni(filePath) {
    if (!fs.existsSync(filePath)) throw new Error(`Input file not found: ${filePath}`);

    const content = fs.readFileSync(filePath, 'utf-8');
    const blocks = [];
    let current = null;

    for (const raw of content.split('\n')) {
        const line = raw.trim();
        if (!line || line.startsWith(';') || line.startsWith('#')) continue;

        if (line.startsWith('[') && line.endsWith(']')) {
            if (current) blocks.push(current);
            current = { name: line.slice(1, -1).trim() };
        } else {
            const [key, ...rest] = line.split('=');
            if (!key || rest.length === 0) throw new Error(`Invalid INI line: ${line}`);
            current[key.trim()] = rest.join('=').trim();
        }
    }
    if (current) blocks.push(current);

    return blocks.map((b, i) => {
        if (!b.url) throw new Error(`Block "${b.name || i}" missing required "url"`);
        const fps = Number(b.framerate || DEFAULTS.fps);
        const duration = Number(b.duration || DEFAULTS.duration);
        if (isNaN(fps) || fps <= 0) throw new Error(`Invalid framerate in "${b.name}"`);
        if (isNaN(duration) || duration <= 0) throw new Error(`Invalid duration in "${b.name}"`);

        return {
            name: b.name || `job_${i}`,
            url: b.url,
            fps,
            duration,
            codec: b.codec || DEFAULTS.codec,
            ffmpegFlags: b.ffmpeg_flags || null
        };
    });
}

function resolveDefaultInputFile() {
    for (const file of DEFAULT_INPUT_FILES) if (fs.existsSync(file)) return file;
    return null;
}

async function recordUrl(job, index, outputDir, progressBar) {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: [
            '--no-sandbox',
            '--disable-gpu',
            '--disable-web-security',
            '--disable-features=IsolateOrigins,site-per-process',
            '--disable-site-isolation-trials'
        ],
        ignoreHTTPSErrors: true
    });

    const page = await browser.newPage();
    await page.setViewport({ width: DEFAULTS.width, height: DEFAULTS.height });

    try {
        await page.goto(job.url, { waitUntil: 'networkidle2', timeout: 60000 });
    } catch (e) {
        console.warn(`!!! Navigation issue (${job.name}): ${e.message}`);
    }

    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const outputFile = path.join(outputDir, `${job.name}_${index}.mov`);

    const ffmpegArgs = job.ffmpegFlags
        ? job.ffmpegFlags.split(' ')
        : [
              '-y',
              '-f', 'image2pipe',
              '-r', String(job.fps),
              '-i', '-',
              '-c:v', job.codec === 'prores' ? 'prores_ks' : job.codec,
              '-pix_fmt', 'yuv422p10le',
              outputFile
          ];

    const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'inherit'] });

    const totalFrames = job.fps * job.duration;

    for (let i = 0; i < totalFrames; i++) {
        const buffer = await page.screenshot({ type: 'png' });
        if (!ffmpeg.stdin.write(buffer)) await new Promise(res => ffmpeg.stdin.once('drain', res));
        await page.evaluate(() => { if (window.nextFrame) window.nextFrame(); });
        progressBar.update(i + 1);
    }

    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => ffmpeg.on('close', code => (code !== 0 ? reject(new Error(`FFmpeg exited with ${code}`)) : resolve())));
    await browser.close();
    progressBar.stop();
    console.log(`✔ Finished: ${outputFile}`);
}

async function runWithLimit(jobs, concurrency, outputDir) {
    const queue = [...jobs];
    const workers = [];

    while (queue.length) {
        while (workers.length < concurrency && queue.length) {
            const job = queue.shift();
            const progressBar = new cliProgress.SingleBar({ format: `[${job.name}] {bar} {percentage}%` }, cliProgress.Presets.shades_classic);
            progressBar.start(job.fps * job.duration, 0);

            const promise = recordUrl(job, job.index, outputDir, progressBar);
            workers.push(promise);
            promise.finally(() => workers.splice(workers.indexOf(promise), 1));
        }
        await Promise.race(workers);
    }
    await Promise.all(workers);
}

program
    .description('Record web pages to video using Puppeteer + FFmpeg')
    .option('-i, --input-file <file>', 'INI or TXT input file')
    .option('-c, --concurrency <number>', 'Max parallel recordings', parseInt)
    .option('-o, --output <dir>', 'Output directory')
    .option('--fps <number>', 'Default framerate', parseInt)
    .option('--duration <number>', 'Default duration', parseInt)
    .option('--codec <string>', 'Default codec')
    .arguments('[urls...]')
    .parse(process.argv);

(async () => {
    const opts = program.opts();
    let jobs = [];

    let inputFile = opts.inputFile || (program.args.length === 0 ? resolveDefaultInputFile() : null);

    try {
        if (inputFile) {
            console.log(`Using input file: ${inputFile}`);
            jobs = parseIni(inputFile);
        } else if (program.args.length > 0) {
            function sanitizeFilename(str) {
                return str.replace(/[^a-z0-9]/gi, '_'); // replace all non-alphanumeric with _
            }

            jobs = program.args.map((url, i) => {
                const baseName = sanitizeFilename(url);
                return {
                    name: baseName,
                    url,
                    fps: opts.fps || DEFAULTS.fps,
                    duration: opts.duration || DEFAULTS.duration,
                    codec: opts.codec || DEFAULTS.codec,
                    ffmpegFlags: null
                };
            });
        } else {
            console.error('No URLs or input file provided.');
            process.exit(1);
        }

        jobs = jobs.map((job, i) => ({ ...job, index: i }));

        const concurrency = opts.concurrency || DEFAULTS.concurrency;
        const outputDir = opts.output || DEFAULTS.outputDir;

        console.log(`Running ${jobs.length} jobs (concurrency: ${concurrency})`);
        await runWithLimit(jobs, concurrency, outputDir);

        console.log('All recordings complete!');
    } catch (err) {
        console.error('Fatal error:', err.message);
        process.exit(1);
    }
})();
