import { useRef, useEffect, useState } from "react";

export default function FallMultiplyCanvas() {
    const [ballCount, setBallCount] = useState(1);
    const canvasRef = useRef(null);

    // 🔊 AUDIO STATE
    const audioRef = useRef({
        ctx: null,
        enabled: false
    });

    const game = useRef({
        rotation: 0,
        balls: [
            {
                x: 200,
                y: 200,
                vx: (Math.random() - 0.5) * 200,
                vy: 0,
                r: 6,
                hue: Math.random() * 360
            }
        ],
        gameOver: false,
        restartTimer: 0
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        // 🔊 INIT AUDIO ON FIRST USER INTERACTION
        function initAudio() {
            if (!audioRef.current.ctx) {
                audioRef.current.ctx =
                    new (window.AudioContext || window.webkitAudioContext)();
                audioRef.current.enabled = true;
            }
        }

        canvas.addEventListener("click", initAudio);
        canvas.addEventListener("touchstart", initAudio);

        // DPI-aware canvas
        const dpr = window.devicePixelRatio || 1;
        const WIDTH = 400;
        const HEIGHT = 400;

        canvas.width = WIDTH * dpr;
        canvas.height = HEIGHT * dpr;
        canvas.style.width = WIDTH + "px";
        canvas.style.height = HEIGHT + "px";
        ctx.scale(dpr, dpr);

        const cx = WIDTH / 2;
        const cy = HEIGHT / 2;

        // Circle
        const radius = 160;
        const gapSize = Math.PI / 6;
        const rotationSpeed = 0.5;

        // Physics
        const GRAVITY = 1200;

        // Fixed timestep
        const FIXED_DT = 1 / 60;
        let accumulator = 0;
        let lastTime = performance.now();

        // 🔊 GAP SOUND
        function playGapSound() {
            if (!audioRef.current.enabled) return;

            const ctx = audioRef.current.ctx;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(600, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(
                200,
                ctx.currentTime + 0.15
            );

            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                ctx.currentTime + 0.15
            );

            osc.connect(gain).connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.15);
        }

        // 🔊 POP SOUND
        function playPopSound() {
            if (!audioRef.current.enabled) return;

            const ctx = audioRef.current.ctx;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "square";
            osc.frequency.setValueAtTime(300, ctx.currentTime);

            gain.gain.setValueAtTime(0.12, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                ctx.currentTime + 0.08
            );

            osc.connect(gain).connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.08);
        }

        function resetGame() {
            game.current.rotation = 0;
            game.current.balls = [
                {
                    x: cx,
                    y: cy,
                    vx: (Math.random() - 0.5) * 200,
                    vy: 0,
                    r: 6,
                    hue: Math.random() * 360
                }
            ];
            game.current.gameOver = false;
            game.current.restartTimer = 0;
        }

        function update(dt) {
            if (game.current.gameOver) {
                game.current.restartTimer -= dt;
                if (game.current.restartTimer <= 0) {
                    resetGame();
                }
                return;
            }

            const balls = game.current.balls;
            const escapedBalls = [];

            game.current.rotation += rotationSpeed * dt;

            for (let i = balls.length - 1; i >= 0; i--) {
                const ball = balls[i];

                ball.vy += GRAVITY * dt;
                ball.x += ball.vx * dt;
                ball.y += ball.vy * dt;

                const dx = ball.x - cx;
                const dy = ball.y - cy;
                const dist = Math.hypot(dx, dy);

                if (dist >= radius - ball.r) {
                    const angle =
                        (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);

                    const gapStart =
                        (game.current.rotation + Math.PI * 2) % (Math.PI * 2);
                    const gapEnd = (gapStart + gapSize) % (Math.PI * 2);

                    const inGap =
                        gapStart < gapEnd
                            ? angle >= gapStart && angle <= gapEnd
                            : angle >= gapStart || angle <= gapEnd;

                    const nx = dx / dist;
                    const ny = dy / dist;
                    const dot = ball.vx * nx + ball.vy * ny;

                    if (inGap && dot > 0) {
                        playGapSound(); // 🔊
                        escapedBalls.push(ball);
                        balls.splice(i, 1);
                    } else {
                        ball.x = cx + nx * (radius - ball.r);
                        ball.y = cy + ny * (radius - ball.r);

                        ball.vx = ball.vx - 2 * dot * nx;
                        ball.vy = ball.vy - 2 * dot * ny;
                    }
                }
            }

            escapedBalls.forEach(() => {
                if (balls.length >= 10000) {
                    game.current.gameOver = true;
                    game.current.restartTimer = 1.5;
                    return;
                }

                playPopSound(); // 🔊

                for (let j = 0; j < 2; j++) {
                    const angle =
                        Math.PI + (Math.random() - 0.5) * Math.PI;
                    const speed = 300 + Math.random() * 150;

                    balls.push({
                        x: cx,
                        y: cy,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        r: 6,
                        hue: Math.random() * 360
                    });
                }
            });
            setBallCount(game.current.balls.length);
        }

        function render() {
            ctx.clearRect(0, 0, WIDTH, HEIGHT);

            ctx.beginPath();
            ctx.arc(
                cx,
                cy,
                radius,
                game.current.rotation + gapSize,
                game.current.rotation + Math.PI * 2
            );
            ctx.strokeStyle = "#4f46e5";
            ctx.lineWidth = 4;
            ctx.stroke();

            game.current.balls.forEach(ball => {
                ctx.beginPath();
                ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
                ctx.fillStyle = `hsl(${ball.hue}, 80%, 60%)`;
                ctx.fill();
            });

            if (game.current.gameOver) {
                ctx.fillStyle = "rgba(0,0,0,0.6)";
                ctx.fillRect(0, 0, WIDTH, HEIGHT);

                ctx.fillStyle = "#fff";
                ctx.font = "bold 28px Arial";
                ctx.textAlign = "center";
                ctx.fillText("GAME OVER", cx, cy - 10);
                ctx.font = "16px Arial";
                ctx.fillText("Ball limit reached (10,000)", cx, cy + 20);
            }
        }

        function loop(now) {
            const deltaTime = Math.min((now - lastTime) / 1000, 0.1);
            lastTime = now;
            accumulator += deltaTime;

            while (accumulator >= FIXED_DT) {
                update(FIXED_DT);
                accumulator -= FIXED_DT;
            }

            render();
            requestAnimationFrame(loop);
        }

        requestAnimationFrame(loop);

        return () => {
            canvas.removeEventListener("click", initAudio);
            canvas.removeEventListener("touchstart", initAudio);
        };
    }, []);

    return (
        <>
            <div
                style={{
                    color: "#fff",
                    fontSize: 18,
                    fontFamily: "monospace",
                    zIndex: 10
                }}
            >
                Balls: {ballCount} / 10,000
            </div>
            <canvas ref={canvasRef} />
        </>
    );

}