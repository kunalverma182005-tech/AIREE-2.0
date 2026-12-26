
const {
    contextBridge,
    ipcRenderer
} = require("electron");

contextBridge.exposeInMainWorld("airee", {

    toggleChat: () => {
        ipcRenderer.send("toggle-chat");
    },

    hideChat: () => {
        ipcRenderer.send("hide-chat");
    },

    sendMessage: (message) => {
        return ipcRenderer.invoke(
            "send-message",
            message
        );
    },

    checkStatus: () => {
        return ipcRenderer.invoke(
            "backend-status"
        );
    }

});
