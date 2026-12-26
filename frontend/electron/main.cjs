
const {
    app,
    BrowserWindow,
    screen,
    ipcMain
} = require("electron");

const path = require("path");

const BACKEND_URL =
    process.env.AIREE_BACKEND_URL ||
    "http://127.0.0.1:64653";

let orbWindow;
let chatWindow;

function createOrb() {

    const { x, y, width, height } =
        screen.getPrimaryDisplay().workArea;

    orbWindow = new BrowserWindow({

        width: 140,
        height: 140,

        x: x + width - 160,
        y: y + Math.floor(height / 2) - 70,

        frame: false,
        transparent: true,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        hasShadow: false,

        webPreferences: {
            preload: path.join(__dirname, "preload.cjs"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    orbWindow.loadFile(
        path.join(__dirname, "orb.html")
    );

    secureWindow(orbWindow);
}

function secureWindow(window) {

    window.webContents.setWindowOpenHandler(() => ({
        action: "deny"
    }));

    window.webContents.on("will-navigate", (event) => {
        event.preventDefault();
    });
}

function positionChat() {

    const orb = orbWindow.getBounds();

    const area =
        screen.getDisplayMatching(orb).workArea;

    const width = 360;
    const height = 500;

    let x = orb.x - width - 12;

    if (x < area.x) {
        x = orb.x + orb.width + 12;
    }

    x = Math.max(
        area.x,
        Math.min(x, area.x + area.width - width)
    );

    const y = Math.max(
        area.y,
        Math.min(
            orb.y - 180,
            area.y + area.height - height
        )
    );

    chatWindow.setPosition(
        Math.round(x),
        Math.round(y)
    );
}

function toggleChat() {

    if (chatWindow && !chatWindow.isDestroyed()) {

        if (chatWindow.isVisible()) {

            chatWindow.hide();

        } else {

            positionChat();
            chatWindow.show();
            chatWindow.focus();
        }

        return;
    }

    chatWindow = new BrowserWindow({

        width: 360,
        height: 500,

        frame: false,
        transparent: true,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        show: false,

        webPreferences: {
            preload: path.join(__dirname, "preload.cjs"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    positionChat();

    chatWindow.loadFile(
        path.join(__dirname, "chat.html")
    );

    secureWindow(chatWindow);

    chatWindow.once("ready-to-show", () => {
        chatWindow.show();
        chatWindow.focus();
    });

    chatWindow.on("closed", () => {
        chatWindow = null;
    });
}

// Toggle mini chat

ipcMain.on("toggle-chat", (event) => {

    if (event.sender === orbWindow?.webContents) {
        toggleChat();
    }

});

// Hide mini chat

ipcMain.on("hide-chat", (event) => {

    if (event.sender === chatWindow?.webContents) {
        chatWindow.hide();
    }

});

// Check backend status

ipcMain.handle("backend-status", async (event) => {

    if (event.sender !== chatWindow?.webContents) {
        return false;
    }

    try {

        const response = await fetch(
            `${BACKEND_URL}/status`,
            {
                signal: AbortSignal.timeout(5000)
            }
        );

        if (!response.ok) return false;

        const data = await response.json();

        return data.status === "online";

    } catch {

        return false;
    }

});

// Send message to AIREE backend

ipcMain.handle("send-message", async (event, message) => {

    if (event.sender !== chatWindow?.webContents) {

        return {
            success: false,
            error: "Unauthorized request"
        };
    }

    if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 10000
    ) {

        return {
            success: false,
            error: "Invalid message"
        };
    }

    try {

        const response = await fetch(
            `${BACKEND_URL}/chat`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message.trim()
                }),

                signal: AbortSignal.timeout(120000)
            }
        );

        if (!response.ok) {

            return {
                success: false,
                error: `Backend error: ${response.status}`
            };
        }

        const data = await response.json();

        if (typeof data.reply !== "string") {

            return {
                success: false,
                error: "Invalid backend response"
            };
        }

        return {
            success: true,
            reply: data.reply
        };

    } catch (error) {

        console.error("AIREE connection error:", error.message);

        return {
            success: false,
            error: "Request failed or timed out. Check backend before retrying."
        };
    }

});

app.whenReady().then(createOrb);

app.on("window-all-closed", () => {
    app.quit();
});
