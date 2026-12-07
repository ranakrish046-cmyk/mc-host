# Mineflayer Render Control Panel

A basic, password-protected dashboard to manually connect/disconnect a Mineflayer bot and send ordinary in-game chat messages.

## Important limitations and permissions
- Use only on a Minecraft server where you have permission to run a bot. Check the server rules first.
- Render's free web services sleep after 15 minutes without inbound HTTP traffic or inbound WebSocket messages. This does **not** guarantee 24/7 bot uptime.
- Render free instances can restart, and their filesystem is ephemeral.
- This project does not implement AFK movement, anti-idle tricks, command execution, combat, farming, or automated gameplay.
- The default Mineflayer authentication mode is offline. If the server requires Microsoft authentication, do not enter your Microsoft password in this panel. Configure a supported authentication flow securely and only for an account you control.

## Local run (Node.js 18+)
1. Extract the ZIP.
2. In this folder run `npm install`.
3. Set environment variables:
   - `PANEL_PASSWORD` = a strong password, at least 12 characters
   - `BOT_USERNAME` = bot name (max 16 characters)
   - `MC_HOST` = `team-10.playmc.world`
   - `MC_PORT` = `25565` (change if your server uses another port)
   - `MC_AUTH` = `offline` (default; only works if server permits offline-mode bots)
4. Run `npm start`.
5. Open `http://localhost:10000` and enter username `panel` plus your `PANEL_PASSWORD` when prompted.

## Deploy to Render
1. Push the extracted project to a GitHub repository.
2. In Render choose **New > Web Service**, connect the repository, and select the Free plan for testing.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables in Render:
   - `PANEL_PASSWORD` (strong, unique; do not commit it)
   - `BOT_USERNAME` (your chosen bot name)
   - `MC_HOST` = `team-10.playmc.world`
   - `MC_PORT` = `25565` unless the server owner gives you a different port
   - `MC_AUTH` = `offline` only if the server allows it
6. Deploy, open the `onrender.com` URL, and use the panel password when prompted.

## Troubleshooting
- `ECONNREFUSED` / timeout: check the host, port, server status, and whether the server permits bots.
- `Invalid credentials` / authentication error: the server may require Microsoft authentication. Do not share account credentials.
- `Kicked`: read the server rules or ask its staff whether bot connections are allowed.
- The dashboard can wake a sleeping Render service, but a sleeping service cannot keep the Minecraft bot connected.
