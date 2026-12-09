# Testing Nitin Dugdhalay in GitHub Codespaces

The first start takes about **5–8 minutes**: it installs PHP, MySQL and Node packages and loads the demo database. Later starts take less than a minute.

## Open the app
1. Wait until the terminal shows **"✅ Setup finished"**.
2. Open the **PORTS** tab at the bottom of the screen.
3. Find **Nitin Dugdhalay app (5174)** and click the 🌐 globe icon. The app opens in a new tab.

## Open it on your mobile
1. In the **PORTS** tab, right-click port **5174**, then choose **Port Visibility → Public**.
2. Copy the address (looks like `https://….app.github.dev`) and open it on your phone.

## Demo logins (password `password123`)
| Role | Mobile |
|---|---|
| Admin | 9876543210 |
| Employee | 9123456789 |
| Customer | 9111111111 |

## Good to know
- The codespace **stops after 30 minutes without use**. Open it again from GitHub (Code → Codespaces); the app starts by itself.
- Data you add here stays in this codespace only. It doesn't change the copy on your own computer.
- If the app doesn't open, run `bash .devcontainer/start.sh` in the terminal. Logs are in `/tmp/api.log` and `/tmp/web.log`.
