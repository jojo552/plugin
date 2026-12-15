/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require("fs");

const edgeLanguages = [
    "de",
    "en",
    "es",
    "fr",
    "pl",
    "pt_BR",
    "ro",
    "ru",
    "sk",
    "sv",
    "tr",
    "uk",
    "zh_CN",
    "zh_TW",
];

function parseLocaleFilePath(resourcePath) {
    const normalized = String(resourcePath).replace(/\\/g, "/");
    const match = normalized.match(/(?:^|\/)_locales\/([^/]+)\/([^/]+)$/);
    if (!match) {
        return null;
    }
    return {
        locale: match[1],
        fileName: match[2],
    };
}

async function shouldCopyPublicFile(resourcePath, browser, readFile = fs.promises.readFile) {
    const normalized = String(resourcePath).replace(/\\/g, "/");
    if (!/(?:^|\/)_locales\//.test(normalized)) {
        return true;
    }

    const localeFile = parseLocaleFilePath(normalized);
    if (!localeFile || localeFile.fileName !== "messages.json") {
        return false;
    }

    const normalizedBrowser = String(browser || "").toLowerCase();
    if (normalizedBrowser === "edge" && !edgeLanguages.includes(localeFile.locale)) {
        return false;
    }

    const data = await readFile(resourcePath);
    const parsed = JSON.parse(data.toString());

    return Boolean(parsed.fullName && parsed.Description);
}

function transformPublicFile(content, resourcePath, browser) {
    const localeFile = parseLocaleFilePath(resourcePath);
    if (!localeFile || localeFile.fileName !== "messages.json") {
        return content;
    }

    const normalizedBrowser = String(browser || "").toLowerCase();
    const parsed = JSON.parse(content.toString());
    if (normalizedBrowser === "safari") {
        parsed.fullName.message = parsed.fullName.message.match(/^.+(?= [-–])/)?.[0] || parsed.fullName.message;
        if (parsed.fullName.message.length > 50) {
            parsed.fullName.message = parsed.fullName.message.slice(0, 47) + "...";
        }

        parsed.Description.message = parsed.Description.message.match(/^.+(?=\. )/)?.[0] || parsed.Description.message;
        if (parsed.Description.message.length > 80) {
            parsed.Description.message = parsed.Description.message.slice(0, 77) + "...";
        }
    }

    if (normalizedBrowser === "edge") {
        parsed.Description.message = parsed.Description.message.match(/^.+(?=\. )/)?.[0] || parsed.Description.message;
        if (parsed.Description.message.length > 132) {
            parsed.Description.message = parsed.Description.message.slice(0, 129) + "...";
        }
    }

    return Buffer.from(JSON.stringify(parsed));
}

module.exports = {
    edgeLanguages,
    parseLocaleFilePath,
    shouldCopyPublicFile,
    transformPublicFile,
};
