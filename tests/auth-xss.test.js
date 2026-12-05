const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName.toUpperCase();
        this.children = [];
        this.attributes = {};
        this.listeners = {};
        this.className = "";
        this.id = "";
        this.href = "";
        this.type = "";
        this._text = "";
    }

    set textContent(value) {
        this._text = String(value);
        this.children = [];
    }

    get textContent() {
        return this._text + this.children.map((child) => child.textContent).join("");
    }

    appendChild(child) {
        this.children.push(child);
        return child;
    }

    append(...children) {
        children.forEach((child) => this.appendChild(child));
    }

    replaceChildren(...children) {
        this._text = "";
        this.children = [...children];
    }

    addEventListener(type, callback) {
        this.listeners[type] = callback;
    }
}

function findById(node, id) {
    if (node.id === id) return node;
    for (const child of node.children) {
        const match = findById(child, id);
        if (match) return match;
    }
    return null;
}

function flatten(node) {
    return [node, ...node.children.flatMap(flatten)];
}

test("account navigation renders user-controlled names as text, not HTML", () => {
    const maliciousName = '<img src=x onerror="globalThis.pwned=true">';
    const slot = new FakeElement("span");
    let onReady;

    const document = {
        getElementById(id) {
            if (id === "nav-auth-slot") return slot;
            return findById(slot, id);
        },
        createElement(tagName) {
            return new FakeElement(tagName);
        },
        addEventListener(event, callback) {
            if (event === "DOMContentLoaded") onReady = callback;
        }
    };

    const localStorage = {
        getItem(key) {
            if (key === "hm_token") return "test-token";
            if (key === "hm_user") {
                return JSON.stringify({
                    name: maliciousName,
                    email: "test@example.com",
                    role: "super_admin"
                });
            }
            return null;
        },
        setItem() {},
        removeItem() {}
    };

    const window = { location: { pathname: "/index.html", href: "" } };
    const context = { document, localStorage, window, console, URLSearchParams, encodeURIComponent };
    const source = fs.readFileSync(path.join(__dirname, "..", "js", "auth.js"), "utf8");

    vm.runInNewContext(source, context, { filename: "js/auth.js" });
    assert.equal(typeof onReady, "function");
    onReady();

    const nodes = flatten(slot);
    assert.equal(nodes.some((node) => node.tagName === "IMG"), false);
    assert.equal(slot.textContent.includes(maliciousName), true);
    assert.equal(nodes.find((node) => node.id === "logout-btn")?.textContent, "Log Out");
    assert.equal(nodes.some((node) => node.className === "account-menu"), true);
    assert.equal(context.pwned, undefined);
});
