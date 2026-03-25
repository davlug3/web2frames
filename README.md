web2frames

web2frames is a small tool I made to turn web animations into video.

Why this exists

I usually work on a laptop, often without a proper desk. When editing videos, doing precise animations with a mouse can get annoying fast—especially when you're not sitting upright.

Typing, though, is always easy.

So instead of fighting with keyframes in a video editor, I just write animations using HTML, CSS, and JavaScript.

web2frames takes that and turns it into a video.

What it does

You build your animation like a normal webpage, then web2frames renders it and exports it as a video you can drop into your editor.

Under the hood it uses:

Node.js
Puppeteer
FFmpeg
Basic usage
Write your animation (HTML/CSS/JS)
Serve it locally (for example: http://localhost:8080)
Run:
node web2frames.js http://localhost:8080
It generates a video file
Import it into Premiere or whatever you use
Notes
Assumes you're already comfortable with web animations
You can use frameworks like React, Vue, Tailwind—but you don’t have to
This is more about speed and convenience than perfect long-term stability
Setup thoughts

I don’t usually work on my own machine, so installing a bunch of stuff directly isn’t ideal.

Right now I use WSL and install everything there—it keeps things contained and easy to manage.

Later on, I might Dockerize this so setup is even simpler.

Goal

Make animation easier when a mouse isn’t.

That’s it.****
