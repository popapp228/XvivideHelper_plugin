/**
 * @name xvivide helper
 * @author popapp228
 * @version 2.2
 * @description Панель комнат. Прозрачный фон, ресайз. Всегда открыта. Поиск по нику. Проверка обновлений. Вкладка друзей.
 */

module.exports = class xvivideHelper {
    constructor(meta) {
        this.meta = meta;

        this.ROLE_ID = "1392204275609763913";

        this.ROLES = {
            "1403454864226521219": { name: "Владелец / Fame", color: "#f1c40f", emoji: "⭐" },
            "1392157027194896495": { name: "Администратор", color: "#ed4245", emoji: "👑" },
            "1392202999312416859": { name: "Куратор", color: "#faa61a", emoji: "🎯" },
            "1392202853262557414": { name: "Разработчик", color: "#5865f2", emoji: "🛠" },
            "1392203198277877863": { name: "Модератор", color: "#3ba55d", emoji: "🛡" },
            "1392203456655397058": { name: "Саппорт", color: "#00b0f4", emoji: "💬" },
            "1392203510824833175": { name: "Ивентер", color: "#eb459e", emoji: "🎉" },
            "1392203595247784127": { name: "Клоузер", color: "#9b59b6", emoji: "🤡" },
            "1392202897223061595": { name: "Diamond", color: "#1abc9c", emoji: "💎" },
            "1392203198126887104": { name: "Platinum", color: "#95a5a6", emoji: "🔷" },
            "1392214345231896778": { name: "VIP", color: "#e67e22", emoji: "✨" },
            "1392203628575592619": { name: "Музыкант", color: "#e91e63", emoji: "🎵" },
            "1449846077808443626": { name: "DEMON XIVIVIDE", color: "#b3001b", emoji: "😈", gradient: "linear-gradient(90deg,#ff2a2a,#7a0010)" },
        };

        this.RED_EMOJI = "🔴";
        this.WHITE_EMOJI = "⚪";

        this.DEFAULT_CONFIG = {
            theme: "midnight",
            customColors: {
                bg1: "#1c1e2e", bg2: "#10111a", accent: "#5865f2",
                text: "#e9ebf5", border: "rgba(140,160,255,0.16)",
                highlight: "#7a88ff",
            },
            bg: {
                transparent: true,
                glass: true,
                opacity: 0.25,
                blur: 16,
                rgba: "",
            },
            visibleRoles: {},
            showRoleChips: true,
            showGenderBadges: true,
            showRoomNumber: true,
            refreshInterval: 5000,
            joinLockMs: 3000,
            compactMode: false,
            fontSize: 12,
            panelWidth: 520,
            panelHeight: 640,
            soundOnJoin: false,
            checkUpdates: true,
            skipUpdatePrompt: "",
        };

        this._config = this._loadConfig();

        this._roomsBox = null;
        this._roomsBody = null;
        this._tabsBar = null;
        this._sortBar = null;
        this._genderBar = null;
        this._filterModal = null;
        this._settingsModal = null;
        this._observer = null;
        this._onSwitch = null;
        this._refreshTimer = null;
        this._updateCheckTimer = null;
        this._lastUpdateCheck = 0;
        this._updateNotified = false;
        this._latestVersion = null;
        this._latestReleaseUrl = null;
        this._updateBtn = null;

        this._rooms = [];
        this._searchQuery = "";

        this._tab = "red";
        this._sortField = "num";
        this._sortDir = "asc";

        this._excludedRoles = new Set();
        this._filterOther = true;

        this._genderFilter = new Set(["girl", "boy"]);

        this._rolesCollapsed = false;

        this._joining = false;
        this._lastJoinAttempt = 0;
        this._joinLockMs = this._config.joinLockMs || 3000;
    }

    // ================= CONFIG =================
    _loadConfig() {
        try {
            if (typeof BdApi !== "undefined" && BdApi.Data && BdApi.Data.load) {
                const saved = BdApi.Data.load("xvivide-helper-config", "config");
                if (saved && typeof saved === "object") {
                    return this._deepMerge(this.DEFAULT_CONFIG, saved);
                }
            }
            const raw = localStorage.getItem("xvivide-helper-config");
            if (raw) {
                const parsed = JSON.parse(raw);
                return this._deepMerge(this.DEFAULT_CONFIG, parsed);
            }
        } catch (e) {}
        return JSON.parse(JSON.stringify(this.DEFAULT_CONFIG));
    }

    _saveConfig() {
        try {
            if (typeof BdApi !== "undefined" && BdApi.Data && BdApi.Data.save) {
                BdApi.Data.save("xvivide-helper-config", "config", this._config);
                return;
            }
            localStorage.setItem("xvivide-helper-config", JSON.stringify(this._config));
        } catch (e) {}
    }

    _deepMerge(base, over) {
        const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
        for (const k of Object.keys(over || {})) {
            if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) &&
                base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) {
                out[k] = this._deepMerge(base[k], over[k]);
            } else out[k] = over[k];
        }
        return out;
    }

    // ================= THEME =================
    _themes() {
        return {
            midnight: { name: "🌙 Midnight", bg1: "#1c1e2e", bg2: "#10111a", accent: "#5865f2", text: "#e9ebf5", border: "rgba(140,160,255,0.16)", highlight: "#7a88ff", headerGrad: "linear-gradient(90deg, rgba(88,101,242,0.22), rgba(235,69,158,0.14), rgba(255,42,42,0.10))", glow: "rgba(88,101,242,0.10)" },
            blood: { name: "🩸 Blood", bg1: "#2a1218", bg2: "#12080c", accent: "#ed4245", text: "#ffe8ea", border: "rgba(255,90,90,0.22)", highlight: "#ff5a5a", headerGrad: "linear-gradient(90deg, rgba(237,66,69,0.28), rgba(122,0,16,0.18), rgba(255,42,42,0.14))", glow: "rgba(237,66,69,0.16)" },
            neon: { name: "💜 Neon", bg1: "#1e1430", bg2: "#0e0818", accent: "#eb459e", text: "#f5e9ff", border: "rgba(235,69,158,0.28)", highlight: "#f06bc0", headerGrad: "linear-gradient(90deg, rgba(235,69,158,0.30), rgba(155,89,182,0.20), rgba(88,101,242,0.14))", glow: "rgba(235,69,158,0.18)" },
            ocean: { name: "🌊 Ocean", bg1: "#10202e", bg2: "#081018", accent: "#00b0f4", text: "#e6f7ff", border: "rgba(0,176,244,0.25)", highlight: "#4fd0ff", headerGrad: "linear-gradient(90deg, rgba(0,176,244,0.25), rgba(26,188,156,0.18), rgba(88,101,242,0.12))", glow: "rgba(0,176,244,0.15)" },
            matrix: { name: "🟢 Matrix", bg1: "#0e1a12", bg2: "#050a07", accent: "#3ba55d", text: "#e0ffe8", border: "rgba(59,165,93,0.28)", highlight: "#4fd67a", headerGrad: "linear-gradient(90deg, rgba(59,165,93,0.28), rgba(26,188,156,0.16), rgba(88,101,242,0.10))", glow: "rgba(59,165,93,0.16)" },
            custom: { name: "🎨 Custom" },
        };
    }

    _activeTheme() {
        const t = this._themes()[this._config.theme] || this._themes().midnight;
        if (this._config.theme === "custom") {
            const c = this._config.customColors;
            return {
                name: "🎨 Custom", bg1: c.bg1, bg2: c.bg2, accent: c.accent, text: c.text,
                border: c.border, highlight: c.highlight,
                headerGrad: `linear-gradient(90deg, ${c.accent}38, ${c.accent}20, transparent)`,
                glow: c.accent + "22",
            };
        }
        return t;
    }

    // ================= HELPERS =================
    _wp() { return (typeof BdApi !== "undefined" && BdApi.Webpack) ? BdApi.Webpack : null; }
    _getStore(name) { const wp = this._wp(); if (!wp || !wp.getStore) return null; try { return wp.getStore(name); } catch (e) { return null; } }
    _getByKeys(...keys) { const wp = this._wp(); if (!wp || !wp.getByKeys) return null; try { return wp.getByKeys(...keys); } catch (e) { return null; } }
    _log(m, d) { d !== undefined ? console.log("[xvivide helper]", m, d) : console.log("[xvivide helper]", m); }
    _toast(m, t) { const UI = BdApi && BdApi.UI ? BdApi.UI : null; if (UI && UI.showToast) UI.showToast(m, { type: t || "info" }); }

    _makeDraggable(el, handle) {
        handle.style.cursor = "move";
        handle.addEventListener("mousedown", (e) => {
            if (e.target.closest && e.target.closest("button")) return;
            e.preventDefault();
            const rect = el.getBoundingClientRect();
            el.style.left = rect.left + "px"; el.style.top = rect.top + "px";
            el.style.right = "auto"; el.style.bottom = "auto";
            const sx = e.clientX, sy = e.clientY, sl = rect.left, st = rect.top;
            const onMove = (ev) => { el.style.left = (sl + ev.clientX - sx) + "px"; el.style.top = (st + ev.clientY - sy) + "px"; };
            const onUp = () => { document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
            document.addEventListener("mousemove", onMove);
            document.addEventListener("mouseup", onUp);
        });
    }

    _makeResizable(el) {
        const addGrip = (css, cursor, axis) => {
            const g = document.createElement("div");
            g.style.cssText = ["position:absolute", "z-index:5", css, "cursor:" + cursor, "user-select:none", "touch-action:none"].join(";");
            g.addEventListener("mousedown", (e) => {
                e.preventDefault(); e.stopPropagation();
                const rect = el.getBoundingClientRect();
                el.style.left = rect.left + "px"; el.style.top = rect.top + "px";
                el.style.right = "auto"; el.style.bottom = "auto";
                const startW = rect.width, startH = rect.height;
                const startX = e.clientX, startY = e.clientY;
                const startL = rect.left, startT = rect.top;
                const onMove = (ev) => {
                    const dx = ev.clientX - startX, dy = ev.clientY - startY;
                    if (axis.includes("x")) {
                        if (axis === "left") {
                            const nw = Math.max(320, startW - dx);
                            el.style.width = nw + "px";
                            el.style.left = (startL + (startW - nw)) + "px";
                        } else el.style.width = Math.max(320, startW + dx) + "px";
                    }
                    if (axis.includes("y")) {
                        if (axis === "top") {
                            const nh = Math.max(200, startH - dy);
                            el.style.height = nh + "px";
                            el.style.top = (startT + (startH - nh)) + "px";
                        } else el.style.height = Math.max(200, startH + dy) + "px";
                    }
                    this._config.panelWidth = parseInt(el.style.width) || this._config.panelWidth;
                    this._config.panelHeight = parseInt(el.style.height) || this._config.panelHeight;
                };
                const onUp = () => {
                    document.removeEventListener("mousemove", onMove);
                    document.removeEventListener("mouseup", onUp);
                    this._saveConfig();
                };
                document.addEventListener("mousemove", onMove);
                document.addEventListener("mouseup", onUp);
            });
            el.appendChild(g);
        };
        addGrip("right:0;bottom:0;width:18px;height:18px;background:linear-gradient(135deg, transparent 45%, rgba(140,160,255,0.7) 50%, transparent 55%);border-radius:0 0 20px 0;", "nwse-resize", "xright,ybottom");
        addGrip("right:0;top:0;bottom:18px;width:6px;", "ew-resize", "xright");
        addGrip("left:0;right:18px;bottom:0;height:6px;", "ns-resize", "ybottom");
        addGrip("left:0;top:0;bottom:0;width:6px;", "ew-resize", "left");
        addGrip("left:0;right:0;top:0;height:6px;", "ns-resize", "top");
        addGrip("left:0;bottom:0;width:18px;height:18px;", "nesw-resize", "left,ybottom");
    }

    _roleChipStyle(role, small) {
        return [
            "display:inline-flex", "align-items:center", "gap:3px",
            "padding:" + (small ? "1px 6px" : "2px 8px"),
            "border-radius:999px", "font-size:" + (small ? "9px" : "10px"),
            "font-weight:800", "white-space:nowrap", "letter-spacing:0.2px",
            "border:1px solid " + role.color + "55",
            "color:" + (role.gradient ? "#fff" : role.color),
            "background:" + (role.gradient ? role.gradient : role.color + "22"),
            role.gradient ? "text-shadow:0 1px 2px rgba(0,0,0,0.6);" : "",
            role.gradient ? "box-shadow:0 2px 10px rgba(255,42,42,0.35);" : "",
        ].join(";");
    }

    // ================= MOUNT PANEL =================
    _mountRoomsBox() {
        if (this._roomsBox && document.body.contains(this._roomsBox)) return;
        if (this._roomsBox) this._roomsBox.remove();

        const theme = this._activeTheme();
        const cfg = this._config;
        const bgCfg = cfg.bg || {};

        let bgStyle;
        if (bgCfg.rgba) bgStyle = bgCfg.rgba;
        else if (bgCfg.transparent) {
            const op = bgCfg.opacity != null ? bgCfg.opacity : 0.25;
            const a = Math.max(0.05, Math.min(0.9, op));
            bgStyle = `linear-gradient(160deg, rgba(28,30,46,${a}) 0%, rgba(16,17,26,${Math.min(1, a + 0.05)}) 100%)`;
        } else bgStyle = `linear-gradient(160deg, ${theme.bg1} 0%, ${theme.bg2} 100%)`;

        const blurPx = bgCfg.blur != null ? bgCfg.blur : 16;

        const box = document.createElement("div");
        box.className = "xvivide-helper-rooms";
        box.style.cssText = [
            "position: fixed", "top: 20px", "right: 20px",
            "width: " + (cfg.panelWidth || 520) + "px",
            "height: " + (cfg.panelHeight || 640) + "px",
            "max-height: 92vh",
            "background: " + bgStyle,
            "color: " + theme.text,
            "border: 1px solid " + theme.border,
            "border-radius: 20px", "z-index: 10001",
            "display: flex", "flex-direction: column",
            "font-family: 'gg sans', 'Segoe UI', sans-serif",
            "font-size: " + (cfg.fontSize || 12) + "px",
            "box-shadow: 0 24px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.03) inset, 0 0 100px " + theme.glow,
            "overflow: hidden",
            bgCfg.glass !== false ? ("backdrop-filter: blur(" + blurPx + "px) saturate(140%);") : "",
        ].join(";");

        const header = document.createElement("div");
        header.style.cssText = "padding:11px 15px;background:" + theme.headerGrad + ";border-bottom:1px solid " + theme.border + ";display:flex;align-items:center;justify-content:space-between;user-select:none;flex-shrink:0;";

        const headerLeft = document.createElement("div");
        headerLeft.innerHTML = `<div style="display:flex;align-items:center;gap:8px;"><span style="font-size:16px;filter:drop-shadow(0 0 8px ${theme.highlight});">💠</span><span style="background:linear-gradient(90deg,${theme.highlight},${theme.accent},${theme.highlight});-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;font-size:14px;letter-spacing:0.4px;">xvivide helper</span><span style="font-size:9px;color:#8f94ab;font-weight:800;padding:2px 6px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:6px;letter-spacing:0.3px;">v${this.meta.version || "?"}</span></div>`;

        const headerRight = document.createElement("div");
        headerRight.style.cssText = "display:flex;align-items:center;gap:6px;";

        const countEl = document.createElement("span");
        countEl.id = "rt-count";
        countEl.style.cssText = "font-size:10px;color:#a3a8c2;font-weight:700;padding:3px 8px;background:rgba(255,255,255,0.05);border-radius:999px;border:1px solid rgba(255,255,255,0.07);";

        const mkHeaderBtn = (txt, bg, fn) => {
            const b = document.createElement("button");
            b.textContent = txt;
            b.style.cssText = "padding:4px 8px;background:" + bg + ";color:#fff;border:1px solid rgba(160,170,255,0.25);border-radius:8px;font-size:10px;font-weight:800;cursor:pointer;transition:all 0.15s;box-shadow:0 3px 8px rgba(0,0,0,0.4);line-height:1.2;";
            b.addEventListener("mouseenter", () => b.style.filter = "brightness(1.15)");
            b.addEventListener("mouseleave", () => b.style.filter = "brightness(1)");
            b.addEventListener("click", fn);
            return b;
        };

        headerRight.appendChild(countEl);
        headerRight.appendChild(mkHeaderBtn("🛠", "linear-gradient(180deg,#4e5470,#363b52)", () => this._openSettingsModal()));
        headerRight.appendChild(mkHeaderBtn("⚙ Фильтры", "linear-gradient(180deg,#4e5470,#363b52)", () => this._openFilterModal()));
        header.appendChild(headerLeft);
        header.appendChild(headerRight);

        const searchWrap = document.createElement("div");
        searchWrap.style.cssText = "padding:8px 12px;background:rgba(18,19,28,0.4);border-bottom:1px solid " + theme.border + ";flex-shrink:0;";

        const searchInput = document.createElement("input");
        searchInput.type = "text";
        searchInput.placeholder = "🔍 Поиск по нику...";
        searchInput.value = this._searchQuery;
        searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:7px 11px;background:rgba(0,0,0,0.35);color:" + theme.text + ";border:1px solid " + theme.border + ";border-radius:10px;font-size:11px;font-weight:700;outline:none;transition:all 0.15s;";
        searchInput.addEventListener("focus", () => { searchInput.style.borderColor = theme.highlight; searchInput.style.boxShadow = "0 0 0 2px " + theme.highlight + "33"; });
        searchInput.addEventListener("blur", () => { searchInput.style.borderColor = theme.border; searchInput.style.boxShadow = "none"; });
        searchInput.addEventListener("input", () => { this._searchQuery = searchInput.value; this._renderRooms(); });
        searchWrap.appendChild(searchInput);

        const tabs = document.createElement("div");
        tabs.style.cssText = "display:flex;background:rgba(8,9,14,0.35);border-bottom:1px solid " + theme.border + ";flex-shrink:0;";
        const makeTab = (id, label) => {
            const t = document.createElement("button");
            t.innerHTML = label; t.dataset.tab = id;
            t.style.cssText = "flex:1;padding:11px 4px;background:transparent;color:#8f94ab;border:none;border-bottom:2px solid transparent;font-size:12px;font-weight:800;cursor:pointer;transition:all 0.15s;letter-spacing:0.3px;";
            t.addEventListener("click", () => { this._tab = id; this._updateTabs(); this._renderGenderBar(); this._renderRooms(); });
            return t;
        };
        tabs.appendChild(makeTab("red", "🔴 Красные"));
        tabs.appendChild(makeTab("white", "⚪ Белые"));
        tabs.appendChild(makeTab("friends", "👥 Друзья"));
        this._tabsBar = tabs;

        const sortBar = document.createElement("div");
        sortBar.style.cssText = "display:flex;padding:8px 12px;background:rgba(18,19,28,0.4);border-bottom:1px solid " + theme.border + ";gap:7px;flex-shrink:0;";
        this._sortBar = sortBar;

        const body = document.createElement("div");
        body.style.cssText = "padding:10px;overflow-y:auto;flex:1;min-height:0;scrollbar-width:thin;scrollbar-color:#4e5470 transparent;";

        const genderBar = document.createElement("div");
        genderBar.style.cssText = "display:flex;padding:10px 12px;background:rgba(18,19,28,0.55);border-top:1px solid " + theme.border + ";gap:9px;flex-shrink:0;";
        this._genderBar = genderBar;

        const watermark = document.createElement("div");
        watermark.textContent = "by: popapp228";
        watermark.style.cssText = "padding:3px 12px 5px;font-size:9px;color:#6e7388;font-weight:600;letter-spacing:0.3px;text-align:center;background:rgba(8,9,14,0.35);border-top:1px solid " + theme.border + ";flex-shrink:0;user-select:none;opacity:0.75;";

        box.appendChild(header);
        box.appendChild(searchWrap);
        box.appendChild(tabs);
        box.appendChild(sortBar);
        box.appendChild(body);
        box.appendChild(genderBar);
        box.appendChild(watermark);
        document.body.appendChild(box);

        this._roomsBox = box;
        this._roomsBody = body;
        this._makeDraggable(box, header);
        this._makeResizable(box);
        this._updateTabs();
        this._renderSortBar();
        this._renderGenderBar();
        this._renderRooms();
    }

    _updateTabs() {
        if (!this._tabsBar) return;
        for (const btn of this._tabsBar.children) {
            const active = btn.dataset.tab === this._tab;
            btn.style.color = active ? "#fff" : "#8f94ab";
            btn.style.borderBottom = active ? "2px solid #9db0ff" : "2px solid transparent";
            btn.style.background = active ? "linear-gradient(180deg, rgba(88,101,242,0.25), transparent)" : "transparent";
        }
    }

    _renderSortBar() {
        if (!this._sortBar) return;
        this._sortBar.innerHTML = "";
        const makeSortBtn = (field, label) => {
            const active = this._sortField === field;
            const b = document.createElement("button");
            b.textContent = label + (active ? (this._sortDir === "asc" ? " ▲" : " ▼") : "");
            b.style.cssText = "flex:1;padding:7px 10px;background:" + (active ? "linear-gradient(180deg,#7a88ff,#4f5bda)" : "linear-gradient(180deg,#3d425a,#2b2f42)") + ";color:#fff;border:1px solid " + (active ? "rgba(170,180,255,0.6)" : "rgba(255,255,255,0.07)") + ";border-radius:10px;font-size:11px;font-weight:800;cursor:pointer;transition:all 0.15s;box-shadow:" + (active ? "0 6px 18px rgba(88,101,242,0.5)" : "0 2px 8px rgba(0,0,0,0.35)") + ";";
            b.addEventListener("click", () => {
                if (this._sortField === field) this._sortDir = this._sortDir === "asc" ? "desc" : "asc";
                else { this._sortField = field; this._sortDir = "asc"; }
                this._renderSortBar(); this._renderRooms();
            });
            return b;
        };
        this._sortBar.appendChild(makeSortBtn("num", "Номер"));
        this._sortBar.appendChild(makeSortBtn("count", "Количество"));
    }

    _countForRoom(r) {
        if (this._tab === "friends") return (r.friendsCount || 0);
        const onlyGirls = this._genderFilter.has("girl") && !this._genderFilter.has("boy");
        const onlyBoys  = this._genderFilter.has("boy")  && !this._genderFilter.has("girl");
        if (onlyGirls) return r.girlsCount;
        if (onlyBoys) return r.boysCount;
        return r.totalCount;
    }

    _renderGenderBar() {
        if (!this._genderBar) return;
        this._genderBar.innerHTML = "";
        if (this._tab === "friends") {
            const base = this._rooms.filter(r => (r.friendsCount || 0) > 0);
            const totalFriends = base.reduce((s, r) => s + (r.friendsCount || 0), 0);
            const info = document.createElement("div");
            info.style.cssText = "flex:1;padding:8px;border-radius:10px;background:rgba(0,176,244,0.10);border:1px solid rgba(0,176,244,0.35);color:#8be3ff;font-size:11px;font-weight:800;text-align:center;";
            info.textContent = "👥 " + base.length + " комнат · " + totalFriends + " друзей в войсе";
            this._genderBar.appendChild(info);
            return;
        }
        const base = this._rooms.filter(r => this._tab === "red" ? r.isRed : r.isWhite);
        const hasRoleFilter = this._excludedRoles.size > 0 || this._filterOther;
        let filtered = base;
        if (hasRoleFilter) filtered = base.filter(r => r.girls.some(g => this._personMatches(g)) || r.boys.some(b => this._personMatches(b)));
        const girlCount = filtered.filter(r => r.girlsCount > 0).length;
        const boyCount = filtered.filter(r => r.boysCount > 0).length;

        const makeBtn = (value, label, color, count) => {
            const active = this._genderFilter.has(value);
            const b = document.createElement("button");
            b.textContent = label + " (" + count + ")";
            b.style.cssText = "flex:1;padding:8px;background:" + (active ? "linear-gradient(180deg," + color + "," + color + "cc)" : "rgba(255,255,255,0.03)") + ";color:" + (active ? "#fff" : "#9aa0b5") + ";border:1px solid " + (active ? color : "rgba(255,255,255,0.08)") + ";border-radius:10px;font-size:11px;font-weight:800;cursor:pointer;transition:all 0.15s;box-shadow:" + (active ? "0 6px 18px " + color + "66" : "none") + ";";
            b.addEventListener("click", () => {
                if (this._genderFilter.has(value)) this._genderFilter.delete(value);
                else this._genderFilter.add(value);
                this._renderGenderBar(); this._renderRooms();
            });
            return b;
        };
        this._genderBar.appendChild(makeBtn("girl", "👩 Девушка", "#eb459e", girlCount));
        this._genderBar.appendChild(makeBtn("boy", "👨 Парень", "#3b82f6", boyCount));
    }

    // ================= FILTER MODAL =================
    _openFilterModal() {
        if (this._filterModal) { this._filterModal.remove(); this._filterModal = null; return; }
        const theme = this._activeTheme();
        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(5,6,10,0.7);backdrop-filter:blur(6px);z-index:10002;display:flex;align-items:center;justify-content:center;";
        const modal = document.createElement("div");
        modal.style.cssText = "width:420px;max-height:560px;background:linear-gradient(160deg," + theme.bg1 + "fa 0%," + theme.bg2 + "fc 100%);color:" + theme.text + ";border:1px solid " + theme.border + ";border-radius:20px;box-shadow:0 26px 70px rgba(0,0,0,0.85),0 0 100px " + theme.glow + ";display:flex;flex-direction:column;font-family:'gg sans','Segoe UI',sans-serif;font-size:12px;overflow:hidden;";

        const titleBar = document.createElement("div");
        titleBar.innerHTML = `<span style="background:linear-gradient(90deg,${theme.highlight},${theme.accent});-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;font-size:14px;">⚙ Фильтр по ролям</span>`;
        titleBar.style.cssText = "padding:16px 18px;background:" + theme.headerGrad + ";border-bottom:1px solid " + theme.border + ";";

        const list = document.createElement("div");
        list.style.cssText = "padding:14px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin;";

        const specialRow = document.createElement("label");
        specialRow.style.cssText = "display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;cursor:pointer;background:rgba(155,89,182,0.10);border:1px solid rgba(155,89,182,0.35);";
        const specialCb = document.createElement("input");
        specialCb.type = "checkbox"; specialCb.checked = this._filterOther;
        specialCb.style.cssText = "accent-color:#9b59b6;width:16px;height:16px;cursor:pointer;";
        specialCb.addEventListener("change", () => { this._filterOther = specialCb.checked; this._renderGenderBar(); this._renderRooms(); updateToggleBtn(); });
        const specialLabel = document.createElement("span");
        specialLabel.textContent = "Прочие роли (роль вне списка)";
        specialLabel.style.cssText = "color:#c58ee8;font-weight:800;";
        specialRow.appendChild(specialCb); specialRow.appendChild(specialLabel);
        list.appendChild(specialRow);

        const sep = document.createElement("div");
        sep.style.cssText = "height:1px;background:linear-gradient(90deg,transparent,rgba(140,160,255,0.3),transparent);margin:4px 0;";
        list.appendChild(sep);

        const rolesHeader = document.createElement("button");
        rolesHeader.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:linear-gradient(180deg,rgba(88,101,242,0.20),rgba(88,101,242,0.08));color:#cfd4ff;border:1px solid rgba(140,160,255,0.25);border-radius:12px;font-size:11px;font-weight:800;cursor:pointer;";
        rolesHeader.textContent = "Роли " + (this._rolesCollapsed ? "▼" : "▲");
        list.appendChild(rolesHeader);

        const rolesWrap = document.createElement("div");
        rolesWrap.style.cssText = "display:" + (this._rolesCollapsed ? "none" : "flex") + ";flex-direction:column;gap:7px;";

        const base = this._rooms.filter(r => this._tab === "red" ? r.isRed : r.isWhite);
        const roleCounts = {};
        for (const r of base) {
            for (const g of r.girls) for (const role of g.roles) roleCounts[role.id] = (roleCounts[role.id] || 0) + 1;
            for (const b of r.boys) for (const role of b.roles) roleCounts[role.id] = (roleCounts[role.id] || 0) + 1;
        }

        const roleCheckboxes = [];
        for (const [id, role] of Object.entries(this.ROLES)) {
            const enabled = !this._excludedRoles.has(id);
            const row = document.createElement("label");
            row.style.cssText = "display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;cursor:pointer;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);";
            const cb = document.createElement("input");
            cb.type = "checkbox"; cb.checked = enabled;
            cb.style.cssText = "accent-color:" + role.color + ";width:16px;height:16px;cursor:pointer;";
            cb.addEventListener("change", () => {
                if (cb.checked) this._excludedRoles.delete(id);
                else this._excludedRoles.add(id);
                this._renderGenderBar(); this._renderRooms(); updateToggleBtn();
            });
            roleCheckboxes.push({ id, cb });
            const label = document.createElement("span");
            label.textContent = role.emoji + " " + role.name + " (" + (roleCounts[id] || 0) + ")";
            label.style.cssText = role.gradient
                ? "background:" + role.gradient + ";-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;"
                : "color:" + role.color + ";font-weight:800;";
            row.appendChild(cb); row.appendChild(label);
            rolesWrap.appendChild(row);
        }
        list.appendChild(rolesWrap);
        rolesHeader.addEventListener("click", () => {
            this._rolesCollapsed = !this._rolesCollapsed;
            rolesHeader.textContent = "Роли " + (this._rolesCollapsed ? "▼" : "▲");
            rolesWrap.style.display = this._rolesCollapsed ? "none" : "flex";
        });

        const footer = document.createElement("div");
        footer.style.cssText = "display:flex;gap:9px;padding:14px 18px;background:rgba(8,9,14,0.55);border-top:1px solid " + theme.border + ";";

        const toggleBtn = document.createElement("button");
        const updateToggleBtn = () => {
            const allExcluded = this._excludedRoles.size >= Object.keys(this.ROLES).length;
            toggleBtn.textContent = allExcluded ? "Включить все" : "Выключить все";
            toggleBtn.style.background = allExcluded ? "linear-gradient(180deg,#4fd67a,#2f9e55)" : "linear-gradient(180deg,#f0605f,#c93a39)";
        };
        toggleBtn.style.cssText = "flex:1;padding:9px;color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;transition:all 0.15s;box-shadow:0 6px 18px rgba(0,0,0,0.4);";
        toggleBtn.addEventListener("click", () => {
            const allExcluded = this._excludedRoles.size >= Object.keys(this.ROLES).length;
            if (allExcluded) { this._excludedRoles.clear(); this._filterOther = true; }
            else { for (const id of Object.keys(this.ROLES)) this._excludedRoles.add(id); this._filterOther = false; }
            for (const { id, cb } of roleCheckboxes) cb.checked = !this._excludedRoles.has(id);
            specialCb.checked = this._filterOther;
            this._renderGenderBar(); this._renderRooms(); updateToggleBtn();
        });
        updateToggleBtn();

        const closeBtn = document.createElement("button");
        closeBtn.textContent = "Закрыть";
        closeBtn.style.cssText = "flex:1;padding:9px;background:linear-gradient(180deg,#7a88ff,#4f5bda);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(88,101,242,0.5);";
        closeBtn.addEventListener("click", () => { overlay.remove(); this._filterModal = null; });

        footer.appendChild(toggleBtn); footer.appendChild(closeBtn);
        modal.appendChild(titleBar); modal.appendChild(list); modal.appendChild(footer);
        overlay.appendChild(modal);
        modal.addEventListener("click", (e) => e.stopPropagation());
        overlay.addEventListener("click", (e) => { if (e.target === overlay) { overlay.remove(); this._filterModal = null; } });
        document.body.appendChild(overlay);
        this._filterModal = overlay;
    }

    // ================= SETTINGS MODAL =================
    _openSettingsModal() {
        if (this._settingsModal) { this._settingsModal.remove(); this._settingsModal = null; return; }
        const theme = this._activeTheme();
        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(5,6,10,0.75);backdrop-filter:blur(8px);z-index:10003;display:flex;align-items:center;justify-content:center;";
        const modal = document.createElement("div");
        modal.style.cssText = "width:500px;max-height:660px;background:linear-gradient(160deg," + theme.bg1 + "fa 0%," + theme.bg2 + "fc 100%);color:" + theme.text + ";border:1px solid " + theme.border + ";border-radius:20px;box-shadow:0 26px 70px rgba(0,0,0,0.85),0 0 100px " + theme.glow + ";display:flex;flex-direction:column;font-family:'gg sans','Segoe UI',sans-serif;font-size:12px;overflow:hidden;";

        const titleBar = document.createElement("div");
        titleBar.innerHTML = `<span style="background:linear-gradient(90deg,${theme.highlight},${theme.accent});-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;font-size:14px;">🛠 Настройки</span>`;
        titleBar.style.cssText = "padding:16px 18px;background:" + theme.headerGrad + ";border-bottom:1px solid " + theme.border + ";";

        const content = document.createElement("div");
        content.style.cssText = "padding:14px 18px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:12px;scrollbar-width:thin;";

        const section = (title) => {
            const s = document.createElement("div");
            s.style.cssText = "font-size:11px;font-weight:900;color:" + theme.highlight + ";letter-spacing:0.5px;margin-top:4px;";
            s.textContent = title; return s;
        };
        const row = (label, control) => {
            const r = document.createElement("div");
            r.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);";
            const l = document.createElement("span");
            l.textContent = label; l.style.cssText = "font-weight:700;font-size:11px;";
            r.appendChild(l); r.appendChild(control); return r;
        };
        const makeToggle = (key, onChange) => {
            const cb = document.createElement("input");
            cb.type = "checkbox"; cb.checked = !!this._config[key];
            cb.style.cssText = "accent-color:" + theme.accent + ";width:16px;height:16px;cursor:pointer;";
            cb.addEventListener("change", () => { this._config[key] = cb.checked; this._saveConfig(); if (onChange) onChange(); });
            return cb;
        };
        const makeTogglePath = (path, onChange) => {
            const cb = document.createElement("input");
            cb.type = "checkbox";
            const val = path.split(".").reduce((o, k) => o && o[k], this._config);
            cb.checked = !!val;
            cb.style.cssText = "accent-color:" + theme.accent + ";width:16px;height:16px;cursor:pointer;";
            cb.addEventListener("change", () => {
                const keys = path.split(".");
                let obj = this._config;
                for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]] = obj[keys[i]] || {};
                obj[keys[keys.length - 1]] = cb.checked;
                this._saveConfig(); if (onChange) onChange();
            });
            return cb;
        };
        const makeRangePath = (path, min, max, step, label, onChange) => {
            const wrap = document.createElement("div");
            wrap.style.cssText = "display:flex;align-items:center;gap:8px;";
            const getVal = () => path.split(".").reduce((o, k) => o && o[k], this._config);
            const setVal = (v) => {
                const keys = path.split(".");
                let obj = this._config;
                for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]] = obj[keys[i]] || {};
                obj[keys[keys.length - 1]] = v;
            };
            const val = document.createElement("span");
            val.textContent = label ? label(getVal()) : getVal();
            val.style.cssText = "min-width:34px;text-align:right;font-weight:800;font-size:11px;color:" + theme.highlight + ";";
            const inp = document.createElement("input");
            inp.type = "range"; inp.min = min; inp.max = max; inp.step = step;
            inp.value = getVal();
            inp.style.cssText = "accent-color:" + theme.accent + ";width:90px;cursor:pointer;";
            inp.addEventListener("input", () => { setVal(parseFloat(inp.value)); val.textContent = label ? label(getVal()) : getVal(); });
            inp.addEventListener("change", () => { this._saveConfig(); if (onChange) onChange(); });
            wrap.appendChild(val); wrap.appendChild(inp); return wrap;
        };

        // THEME
        content.appendChild(section("🎨 Тема"));
        const themeSelect = document.createElement("select");
        themeSelect.style.cssText = "padding:8px 10px;background:rgba(0,0,0,0.3);color:" + theme.text + ";border:1px solid " + theme.border + ";border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        const themes = this._themes();
        for (const key of Object.keys(themes)) {
            const o = document.createElement("option");
            o.value = key; o.textContent = themes[key].name;
            o.selected = this._config.theme === key;
            themeSelect.appendChild(o);
        }
        themeSelect.addEventListener("change", () => { this._config.theme = themeSelect.value; this._saveConfig(); this._remountPanel(); });
        content.appendChild(row("Выбор темы", themeSelect));

        // BACKGROUND
        content.appendChild(section("🪟 Фон панели"));
        content.appendChild(row("Прозрачный фон", makeTogglePath("bg.transparent", () => this._remountPanel())));
        content.appendChild(row("Стекло (blur)", makeTogglePath("bg.glass", () => this._remountPanel())));
        content.appendChild(row("Плотность фона", makeRangePath("bg.opacity", 0.05, 0.95, 0.05, v => Math.round(v * 100) + "%", () => this._remountPanel())));
        content.appendChild(row("Сила blur", makeRangePath("bg.blur", 0, 40, 1, v => v + "px", () => this._remountPanel())));

        // APPEARANCE
        content.appendChild(section("🖥 Внешний вид"));
        content.appendChild(row("Размер шрифта", makeRangePath("fontSize", 10, 16, 1, v => v + "px", () => this._remountPanel())));
        content.appendChild(row("Компактный режим", makeToggle("compactMode", () => this._renderRooms())));
        content.appendChild(row("Интервал обновления", makeRangePath("refreshInterval", 1000, 30000, 1000, v => v + "мс", () => {
            if (this._refreshTimer) { clearInterval(this._refreshTimer); this._refreshTimer = setInterval(() => this._refreshRooms(), this._config.refreshInterval); }
        })));

        // UPDATES
        content.appendChild(section("🔄 Обновления"));
        content.appendChild(row("Проверять обновления", makeToggle("checkUpdates", () => {
            if (this._config.checkUpdates) {
                this._lastUpdateCheck = 0;
                this._updateNotified = false;
                this._checkUpdate(true);
            }
        })));

        const updateRow = document.createElement("div");
        updateRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);";
        const updateLabel = document.createElement("span");
        updateLabel.textContent = "Проверить сейчас";
        updateLabel.style.cssText = "font-weight:700;font-size:11px;";
        const updateBtn2 = document.createElement("button");
        updateBtn2.textContent = "🔄 Обновить";
        updateBtn2.style.cssText = "padding:5px 10px;background:linear-gradient(180deg,#4fd67a,#2f9e55);color:#fff;border:none;border-radius:8px;font-size:11px;font-weight:800;cursor:pointer;";
        updateBtn2.addEventListener("click", async () => {
            updateBtn2.textContent = "⏳...";
            updateBtn2.disabled = true;
            this._lastUpdateCheck = 0;
            this._updateNotified = false;
            await this._checkUpdate(false);
            updateBtn2.textContent = "🔄 Обновить";
            updateBtn2.disabled = false;
        });
        updateRow.appendChild(updateLabel);
        updateRow.appendChild(updateBtn2);
        content.appendChild(updateRow);

        // DISPLAY
        content.appendChild(section("👁 Отображение"));
        content.appendChild(row("Чипы ролей", makeToggle("showRoleChips", () => this._renderRooms())));
        content.appendChild(row("♀/♂ Бейджи", makeToggle("showGenderBadges", () => this._renderRooms())));
        content.appendChild(row("Номер комнаты", makeToggle("showRoomNumber", () => this._renderRooms())));

        // ROLE VISIBILITY
        content.appendChild(section("🏷 Видимость ролей в списке"));
        for (const [id, role] of Object.entries(this.ROLES)) {
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = this._config.visibleRoles[id] !== false;
            cb.style.cssText = "accent-color:" + role.color + ";width:16px;height:16px;cursor:pointer;";
            cb.addEventListener("change", () => { this._config.visibleRoles[id] = cb.checked; this._saveConfig(); this._renderRooms(); });
            const r = document.createElement("div");
            r.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);";
            const s = document.createElement("span");
            s.textContent = role.emoji + " " + role.name;
            s.style.cssText = "font-weight:700;font-size:11px;color:" + role.color + ";";
            r.appendChild(s); r.appendChild(cb);
            content.appendChild(r);
        }

        const footer = document.createElement("div");
        footer.style.cssText = "display:flex;gap:9px;padding:14px 18px;background:rgba(8,9,14,0.55);border-top:1px solid " + theme.border + ";";
        const resetBtn = document.createElement("button");
        resetBtn.textContent = "Сбросить";
        resetBtn.style.cssText = "flex:1;padding:9px;background:linear-gradient(180deg,#f0605f,#c93a39);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        resetBtn.addEventListener("click", () => {
            if (confirm("Сбросить все настройки?")) {
                this._config = JSON.parse(JSON.stringify(this.DEFAULT_CONFIG));
                this._searchQuery = "";
                this._saveConfig();
                overlay.remove(); this._settingsModal = null;
                this._remountPanel();
                this._toast("Настройки сброшены", "info");
            }
        });
        const closeBtn = document.createElement("button");
        closeBtn.textContent = "Закрыть";
        closeBtn.style.cssText = "flex:1;padding:9px;background:linear-gradient(180deg,#7a88ff,#4f5bda);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        closeBtn.addEventListener("click", () => { overlay.remove(); this._settingsModal = null; this._remountPanel(); });
        footer.appendChild(resetBtn); footer.appendChild(closeBtn);

        modal.appendChild(titleBar); modal.appendChild(content); modal.appendChild(footer);
        overlay.appendChild(modal);
        modal.addEventListener("click", (e) => e.stopPropagation());
        overlay.addEventListener("click", (e) => { if (e.target === overlay) { overlay.remove(); this._settingsModal = null; } });
        document.body.appendChild(overlay);
        this._settingsModal = overlay;
    }

    _remountPanel() {
        if (this._roomsBox) { this._roomsBox.remove(); this._roomsBox = null; }
        this._updateBtn = null;
        this._mountRoomsBox();
        this._refreshRooms();
    }

    // ================= UPDATE CHECK =================
    _showUpdatePrompt(latest, url) {
        const theme = this._activeTheme();
        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(5,6,10,0.75);backdrop-filter:blur(8px);z-index:10004;display:flex;align-items:center;justify-content:center;";

        const modal = document.createElement("div");
        modal.style.cssText = "width:420px;background:linear-gradient(160deg," + theme.bg1 + "fa 0%," + theme.bg2 + "fc 100%);color:" + theme.text + ";border:1px solid " + theme.border + ";border-radius:20px;box-shadow:0 26px 70px rgba(0,0,0,0.85),0 0 100px " + theme.glow + ";display:flex;flex-direction:column;font-family:'gg sans','Segoe UI',sans-serif;font-size:12px;overflow:hidden;";

        const title = document.createElement("div");
        title.innerHTML = `<span style="background:linear-gradient(90deg,${theme.highlight},${theme.accent});-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;font-size:15px;">🔄 Доступно обновление</span>`;
        title.style.cssText = "padding:16px 18px;background:" + theme.headerGrad + ";border-bottom:1px solid " + theme.border + ";";

        const body = document.createElement("div");
        body.style.cssText = "padding:18px;display:flex;flex-direction:column;gap:12px;";

        const text = document.createElement("div");
        text.innerHTML = `Вышла новая версия <b style="color:${theme.highlight}">v${latest}</b>.<br>У тебя установлена <b>v${this.meta.version}</b>.<br><br>Обновить сейчас?`;
        text.style.cssText = "font-size:12px;line-height:1.6;font-weight:600;";
        body.appendChild(text);

        const checkRow = document.createElement("label");
        checkRow.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = false;
        cb.style.cssText = "accent-color:" + theme.accent + ";width:15px;height:15px;cursor:pointer;";
        const cbLabel = document.createElement("span");
        cbLabel.textContent = "Не показывать снова";
        cbLabel.style.cssText = "font-weight:700;font-size:11px;";
        checkRow.appendChild(cb);
        checkRow.appendChild(cbLabel);
        body.appendChild(checkRow);

        const footer = document.createElement("div");
        footer.style.cssText = "display:flex;gap:9px;padding:14px 18px;background:rgba(8,9,14,0.55);border-top:1px solid " + theme.border + ";";

        const laterBtn = document.createElement("button");
        laterBtn.textContent = "Позже";
        laterBtn.style.cssText = "flex:1;padding:9px;background:linear-gradient(180deg,#4e5470,#363b52);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        laterBtn.addEventListener("click", () => {
            if (cb.checked) { this._config.skipUpdatePrompt = latest; this._saveConfig(); }
            overlay.remove();
        });

        const updateBtn = document.createElement("button");
        updateBtn.textContent = "🔄 Обновить";
        updateBtn.style.cssText = "flex:1;padding:9px;background:linear-gradient(180deg,#4fd67a,#2f9e55);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        updateBtn.addEventListener("click", () => {
            if (cb.checked) { this._config.skipUpdatePrompt = latest; this._saveConfig(); }
            try { window.open(url, "_blank"); } catch (e) {}
            overlay.remove();
        });

        footer.appendChild(laterBtn);
        footer.appendChild(updateBtn);

        modal.appendChild(title);
        modal.appendChild(body);
        modal.appendChild(footer);
        overlay.appendChild(modal);
        modal.addEventListener("click", (e) => e.stopPropagation());
        overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
        document.body.appendChild(overlay);
    }

    _openUpdateConfirm() {
        if (!this._latestVersion) return;
        const theme = this._activeTheme();
        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(5,6,10,0.75);backdrop-filter:blur(8px);z-index:10004;display:flex;align-items:center;justify-content:center;";
        const modal = document.createElement("div");
        modal.style.cssText = "width:380px;background:linear-gradient(160deg," + theme.bg1 + "fa 0%," + theme.bg2 + "fc 100%);color:" + theme.text + ";border:1px solid " + theme.border + ";border-radius:20px;box-shadow:0 26px 70px rgba(0,0,0,0.85),0 0 100px " + theme.glow + ";display:flex;flex-direction:column;font-family:'gg sans','Segoe UI',sans-serif;font-size:12px;overflow:hidden;";
        const t = document.createElement("div");
        t.innerHTML = `<span style="font-weight:900;font-size:14px;">🔄 Обновление</span>`;
        t.style.cssText = "padding:14px 18px;background:" + theme.headerGrad + ";border-bottom:1px solid " + theme.border + ";";
        const b = document.createElement("div");
        b.innerHTML = `Обновить до <b style="color:${theme.highlight}">v${this._latestVersion}</b>?`;
        b.style.cssText = "padding:16px 18px;font-size:12px;font-weight:600;";
        const f = document.createElement("div");
        f.style.cssText = "display:flex;gap:9px;padding:12px 18px;background:rgba(8,9,14,0.55);border-top:1px solid " + theme.border + ";";
        const no = document.createElement("button");
        no.textContent = "Отмена";
        no.style.cssText = "flex:1;padding:8px;background:linear-gradient(180deg,#4e5470,#363b52);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        no.addEventListener("click", () => overlay.remove());
        const yes = document.createElement("button");
        yes.textContent = "Обновить";
        yes.style.cssText = "flex:1;padding:8px;background:linear-gradient(180deg,#4fd67a,#2f9e55);color:#fff;border:none;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;";
        yes.addEventListener("click", () => { try { window.open(this._latestReleaseUrl, "_blank"); } catch (e) {} overlay.remove(); });
        f.appendChild(no); f.appendChild(yes);
        modal.appendChild(t); modal.appendChild(b); modal.appendChild(f);
        overlay.appendChild(modal);
        modal.addEventListener("click", (e) => e.stopPropagation());
        overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
        document.body.appendChild(overlay);
    }

    _ensureUpdateButton() {
        if (!this._roomsBox || this._updateBtn) return;
        const btns = this._roomsBox.querySelectorAll("button");
        let ref = null;
        for (const b of btns) {
            if (b.textContent === "🛠") { ref = b.parentElement; break; }
        }
        if (!ref) return;
        const btn = document.createElement("button");
        btn.textContent = "🔄";
        btn.style.cssText = "padding:4px 8px;background:linear-gradient(180deg,#4fd67a,#2f9e55);color:#fff;border:1px solid rgba(160,170,255,0.25);border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;transition:all 0.15s;box-shadow:0 3px 8px rgba(0,0,0,0.4);line-height:1.2;";
        btn.addEventListener("mouseenter", () => btn.style.filter = "brightness(1.15)");
        btn.addEventListener("mouseleave", () => btn.style.filter = "brightness(1)");
        btn.addEventListener("click", () => this._openUpdateConfirm());
        ref.insertBefore(btn, ref.children[1]);
        this._updateBtn = btn;
    }

    async _checkUpdate(silent) {
        if (this._config.checkUpdates === false) return;
        try {
            const now = Date.now();
            if (now - this._lastUpdateCheck < 6 * 60 * 60 * 1000) return;
            this._lastUpdateCheck = now;

            const res = await fetch("https://api.github.com/repos/popapp228/XvivideHelper_plugin/releases/latest", {
                headers: { "Accept": "application/vnd.github+json" },
            });
            if (!res.ok) return;
            const data = await res.json();
            const latest = (data.tag_name || "").replace(/^v/i, "").trim();
            const current = String(this.meta.version || "").replace(/^v/i, "").trim();
            if (!latest || !current) return;

            const cmp = (a, b) => {
                const pa = a.split(".").map(n => parseInt(n, 10) || 0);
                const pb = b.split(".").map(n => parseInt(n, 10) || 0);
                const len = Math.max(pa.length, pb.length);
                for (let i = 0; i < len; i++) {
                    const x = pa[i] || 0, y = pb[i] || 0;
                    if (x > y) return 1;
                    if (x < y) return -1;
                }
                return 0;
            };

            if (cmp(latest, current) > 0) {
                this._latestVersion = latest;
                this._latestReleaseUrl = data.html_url || "https://github.com/popapp228/XvivideHelper_plugin/releases";

                this._ensureUpdateButton();
                if (this._config.skipUpdatePrompt !== latest) {
                    if (!this._updateNotified) {
                        this._updateNotified = true;
                        this._showUpdatePrompt(latest, this._latestReleaseUrl);
                    }
                }
                if (!silent) this._log("Update available: v" + latest + " (current v" + current + ")");
            } else if (!silent) {
                this._toast("У тебя уже последняя версия (v" + current + ")", "success");
            }
        } catch (e) {
            if (!silent) this._log("update check failed: " + e.message);
        }
    }

    // ================= ROOM LOGIC =================
    _roomNumber(channelName) {
        if (!channelName) return Number.MAX_SAFE_INTEGER;
        let s = String(channelName).replace(/🔴/g, "").replace(/⚪/g, "").trim();
        const m = s.match(/(\d+)/);
        return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
    }
    _isRedChannel(channelId) {
        const ChannelStore = this._getStore("ChannelStore");
        if (!ChannelStore) return false;
        try { const ch = ChannelStore.getChannel(channelId); return ch && ch.name && ch.name.includes(this.RED_EMOJI); } catch (e) { return false; }
    }
    _isWhiteChannel(channelId) {
        const ChannelStore = this._getStore("ChannelStore");
        if (!ChannelStore) return false;
        try { const ch = ChannelStore.getChannel(channelId); return ch && ch.name && ch.name.includes(this.WHITE_EMOJI); } catch (e) { return false; }
    }
    _channelName(channelId) {
        const ChannelStore = this._getStore("ChannelStore");
        if (!ChannelStore) return channelId;
        try { const ch = ChannelStore.getChannel(channelId); return (ch && ch.name) || channelId; } catch (e) { return channelId; }
    }
    _channelUserLimit(channelId) {
        const ChannelStore = this._getStore("ChannelStore");
        if (!ChannelStore) return 0;
        try {
            const ch = ChannelStore.getChannel(channelId);
            if (!ch) return 0;
            const lim = ch.userLimit != null ? Number(ch.userLimit) : 0;
            return isFinite(lim) ? lim : 0;
        } catch (e) { return 0; }
    }
    _hasRole(member, roleId) {
        if (!member || !member.roles) return false;
        if (Array.isArray(member.roles)) return member.roles.includes(roleId);
        return Object.prototype.hasOwnProperty.call(member.roles, roleId);
    }
    _getMember(guildId, userId) {
        const MemberStore = this._getStore("GuildMemberStore");
        if (!MemberStore || !MemberStore.getMember) return null;
        try { return MemberStore.getMember(guildId, userId); } catch (e) { return null; }
    }
    _getMemberRoles(member) {
        if (!member || !member.roles) return [];
        const ids = Array.isArray(member.roles) ? member.roles : Object.keys(member.roles);
        return ids.map(id => ({ id, ...this.ROLES[id] })).filter(r => r.name && this._config.visibleRoles[r.id] !== false);
    }
    _memberName(member, userId) {
        if (member && member.nick) return member.nick;
        const UserStore = this._getStore("UserStore");
        if (UserStore && UserStore.getUser) {
            try {
                const u = UserStore.getUser(userId);
                if (u) { if (u.globalName) return u.globalName; if (u.username) return u.username; }
            } catch (e) {}
        }
        if (member && member.user) {
            if (member.user.globalName) return member.user.globalName;
            if (member.user.username) return member.user.username;
        }
        return userId;
    }

    // ==== FRIENDS ====
    _getFriendIds() {
        const out = new Set();
        const RS = this._getStore("RelationshipStore");
        if (RS) {
            try {
                if (typeof RS.getFriendIDs === "function") {
                    const ids = RS.getFriendIDs();
                    if (Array.isArray(ids)) for (const id of ids) out.add(id);
                    else if (ids && typeof ids === "object") for (const id of Object.keys(ids)) out.add(id);
                }
            } catch (e) {}
            try {
                if (typeof RS.isFriend === "function") {
                    const MemberStore = this._getStore("GuildMemberStore");
                    const GuildStore = this._getStore("GuildStore");
                    const guilds = GuildStore && GuildStore.getGuilds ? GuildStore.getGuilds() : {};
                    for (const g of Object.values(guilds)) {
                        const members = MemberStore && MemberStore.getMembers ? MemberStore.getMembers(g.id) : (g && g.members);
                        if (!members) continue;
                        for (const m of Object.values(members)) {
                            const uid = m.user ? m.user.id : (m.userId || m.id);
                            if (uid && RS.isFriend(uid)) out.add(uid);
                        }
                    }
                }
            } catch (e) {}
        }
        return out;
    }

    _channelOccupants(guildId, channelId) {
        const MemberStore = this._getStore("GuildMemberStore");
        const VoiceStateStore = this._getStore("VoiceStateStore");
        const GuildStore = this._getStore("GuildStore");
        const result = { girls: [], boys: [] };
        let voiceStates = null;
        if (VoiceStateStore) {
            for (const fn of ["getVoiceStatesForChannel", "getVoiceStates", "getVoiceStatesForGuild"]) {
                if (typeof VoiceStateStore[fn] === "function") {
                    try { const r = VoiceStateStore[fn](channelId); if (r) { voiceStates = r; break; } } catch (e) {}
                }
            }
        }
        const getMember = (userId) => {
            if (!MemberStore || !MemberStore.getMember) return null;
            try { return MemberStore.getMember(guildId, userId); } catch (e) { return null; }
        };
        const pushUser = (userId) => {
            if (!userId) return;
            const m = getMember(userId);
            if (m && this._hasRole(m, this.ROLE_ID)) result.girls.push(userId);
            else result.boys.push(userId);
        };
        if (voiceStates && typeof voiceStates === "object") {
            const vals = Array.isArray(voiceStates) ? voiceStates : Object.values(voiceStates);
            for (const vs of vals) {
                if (!vs) continue;
                const uId = vs.userId || (vs.user && vs.user.id);
                if (uId) pushUser(uId);
            }
            if (result.girls.length + result.boys.length > 0) return result;
        }
        const guild = GuildStore && GuildStore.getGuild ? GuildStore.getGuild(guildId) : null;
        let members = {};
        if (MemberStore && MemberStore.getMembers) { try { members = MemberStore.getMembers(guildId) || {}; } catch (e) {} }
        if (!Object.keys(members).length && guild && guild.members) members = guild.members;
        for (const m of Object.values(members)) {
            if (!m) continue;
            const userId = m.user ? m.user.id : (m.userId || m.id);
            if (!userId) continue;
            let vs = null;
            if (VoiceStateStore) {
                for (const fn of ["getVoiceState", "getState", "getVoiceStateForUser"]) {
                    if (typeof VoiceStateStore[fn] === "function") {
                        try { const r = VoiceStateStore[fn](guildId, userId); if (r !== undefined) { vs = r; break; } } catch (e) {}
                    }
                }
            }
            if (vs && vs.channelId === channelId) {
                if (this._hasRole(m, this.ROLE_ID)) result.girls.push(userId);
                else result.boys.push(userId);
            }
        }
        return result;
    }

    _collectRooms() {
        const GuildStore = this._getStore("GuildStore");
        const MemberStore = this._getStore("GuildMemberStore");
        const VoiceStateStore = this._getStore("VoiceStateStore");
        const VoiceActions = this._getByKeys("selectVoiceChannel");
        if (!GuildStore || !MemberStore || !VoiceActions) return [];
        const friendIds = this._getFriendIds();
        let guildList = [];
        if (typeof GuildStore.getGuilds === "function") {
            const g = GuildStore.getGuilds();
            if (g && Object.keys(g).length) guildList = Object.values(g);
        }
        if (!guildList.length && typeof GuildStore.getGuildIds === "function") {
            const ids = GuildStore.getGuildIds() || [];
            guildList = ids.map(id => GuildStore.getGuild(id)).filter(Boolean);
        }
        const getVS = (guildId, userId) => {
            if (VoiceStateStore) {
                for (const fn of ["getVoiceState", "getState", "getVoiceStateForUser"]) {
                    if (typeof VoiceStateStore[fn] === "function") {
                        try { const r = VoiceStateStore[fn](guildId, userId); if (r !== undefined) return r; } catch (e) {}
                    }
                }
            }
            if (VoiceActions && typeof VoiceActions.getVoiceState === "function") {
                try { return VoiceActions.getVoiceState(guildId, userId); } catch (e) {}
            }
            return null;
        };
        const getMembers = (guild) => {
            if (typeof MemberStore.getMembers === "function") {
                try { const m = MemberStore.getMembers(guild.id); if (m && Object.keys(m).length) return m; } catch (e) {}
            }
            if (typeof MemberStore.getMemberIds === "function") {
                try {
                    const ids = MemberStore.getMemberIds(guild.id) || [];
                    const out = {};
                    for (const id of ids) { const mem = MemberStore.getMember(guild.id, id); if (mem) out[id] = mem; }
                    if (Object.keys(out).length) return out;
                } catch (e) {}
            }
            if (guild.members) return guild.members;
            return {};
        };
        const channelsMap = new Map();
        for (const guild of guildList) {
            if (!guild) continue;
            const members = getMembers(guild);
            for (const m of Object.values(members)) {
                if (!m) continue;
                const userId = m.user ? m.user.id : (m.userId || m.id);
                if (!userId) continue;
                const vs = getVS(guild.id, userId);
                if (!vs || !vs.channelId) continue;
                if (!this._isRedChannel(vs.channelId) && !this._isWhiteChannel(vs.channelId)) continue;
                if (!channelsMap.has(vs.channelId)) {
                    channelsMap.set(vs.channelId, { guildId: guild.id, channelId: vs.channelId, channelName: this._channelName(vs.channelId), girls: [] });
                }
                if (this._hasRole(m, this.ROLE_ID)) {
                    const name = this._memberName(m, userId);
                    const roles = this._getMemberRoles(m);
                    const allRoleIds = Array.isArray(m.roles) ? m.roles : Object.keys(m.roles || {});
                    channelsMap.get(vs.channelId).girls.push({ userId, name, roles, allRoleIds });
                }
            }
        }
        const rooms = [];
        for (const info of channelsMap.values()) {
            const occ = this._channelOccupants(info.guildId, info.channelId);
            const limit = this._channelUserLimit(info.channelId);
            const total = occ.girls.length + occ.boys.length;
            const boysDetailed = occ.boys.map(userId => {
                const m = this._getMember(info.guildId, userId);
                const name = this._memberName(m, userId);
                const roles = this._getMemberRoles(m);
                const allRoleIds = m ? (Array.isArray(m.roles) ? m.roles : Object.keys(m.roles || {})) : [];
                return { userId, name, roles, allRoleIds };
            });
            const friendsInRoom = [];
            for (const g of info.girls) if (friendIds.has(g.userId)) friendsInRoom.push(g);
            for (const b of boysDetailed) if (friendIds.has(b.userId)) friendsInRoom.push(b);
            const roleIdsSet = new Set();
            for (const g of info.girls) for (const r of g.roles) roleIdsSet.add(r.id);
            for (const b of boysDetailed) for (const r of b.roles) roleIdsSet.add(r.id);
            rooms.push({
                guildId: info.guildId, channelId: info.channelId,
                channelName: info.channelName, number: this._roomNumber(info.channelName),
                girls: info.girls, boys: boysDetailed,
                girlsCount: occ.girls.length, boysCount: occ.boys.length,
                totalCount: total, limit,
                full: limit > 0 && total >= limit,
                isRed: this._isRedChannel(info.channelId),
                isWhite: this._isWhiteChannel(info.channelId),
                roleIds: Array.from(roleIdsSet),
                friends: friendsInRoom,
                friendsCount: friendsInRoom.length,
            });
        }
        return rooms;
    }

    _sortRooms(rooms) {
        const dir = this._sortDir === "asc" ? 1 : -1;
        return rooms.slice().sort((a, b) => {
            if (this._sortField === "count") {
                const ca = this._countForRoom(a), cb = this._countForRoom(b);
                if (ca < cb) return -1 * dir;
                if (ca > cb) return 1 * dir;
                return 0;
            }
            if (a.number < b.number) return -1 * dir;
            if (a.number > b.number) return 1 * dir;
            return 0;
        });
    }

    _personMatches(person) {
        const knownIds = Object.keys(this.ROLES);
        const personKnown = (person.roles || []).map(r => r.id);
        const personAll = person.allRoleIds || [];
        for (const id of this._excludedRoles) if (personKnown.includes(id)) return false;
        if (this._filterOther) {
            const outside = personAll.filter(id => !knownIds.includes(id) && id !== this.ROLE_ID);
            if (outside.length === 0) return false;
        }
        return true;
    }
    _visibleRooms() {
        if (this._genderFilter.size === 0 && this._tab !== "friends") return [];
        let list;
        if (this._tab === "friends") {
            list = this._rooms.filter(r => (r.friendsCount || 0) > 0);
        } else {
            list = this._rooms.filter(r => this._tab === "red" ? r.isRed : r.isWhite);
        }
        const hasRoleFilter = this._excludedRoles.size > 0 || this._filterOther;
        const onlyGirls = this._genderFilter.has("girl") && !this._genderFilter.has("boy");
        const onlyBoys  = this._genderFilter.has("boy")  && !this._genderFilter.has("girl");
        if (hasRoleFilter && this._tab !== "friends") {
            list = list.filter(r => {
                if (onlyGirls) return r.girls.some(g => this._personMatches(g));
                if (onlyBoys) return r.boys.some(b => this._personMatches(b));
                return r.girls.some(g => this._personMatches(g)) || r.boys.some(b => this._personMatches(b));
            });
        }
        if (this._tab !== "friends") {
            list = list.filter(r => {
                if (!this._genderFilter.has("girl") && r.girlsCount > 0) return false;
                if (!this._genderFilter.has("boy") && r.boysCount > 0) return false;
                return true;
            });
        }
        const q = (this._searchQuery || "").trim().toLowerCase();
        if (q) {
            list = list.filter(r => {
                const all = [...r.girls, ...r.boys];
                return all.some(p => (p.name || "").toLowerCase().includes(q));
            });
        }
        return this._sortRooms(list);
    }

    _renderRooms() {
        if (!this._roomsBody) return;
        this._roomsBody.innerHTML = "";
        const visible = this._visibleRooms();
        const countEl = this._roomsBox ? this._roomsBox.querySelector("#rt-count") : null;
        if (countEl) countEl.textContent = visible.length + " комнат" + (visible.length === 1 ? "а" : "");

        if (!visible.length) {
            const empty = document.createElement("div");
            empty.textContent = this._tab === "friends"
                ? (this._searchQuery ? "Друзей с таким ником не найдено" : "Твои друзья нигде не сидят в войсе")
                : (this._genderFilter.size === 0
                    ? "Выбери «Девушка» или «Парень» внизу"
                    : (this._tab === "red" ? "Нет подходящих красных комнат" : "Нет подходящих белых комнат"));
            empty.style.cssText = "color:#8f94ab;text-align:center;padding:28px 0;font-weight:700;";
            this._roomsBody.appendChild(empty);
            return;
        }

        const cfg = this._config;
        const compact = !!cfg.compactMode;

        visible.forEach((r, i) => {
            const row = document.createElement("div");
            const allNames = [...r.girls, ...r.boys].map(p => p.name);
            const names = allNames.length ? allNames.join(", ") : "—";
            const limitStr = r.limit > 0 ? (r.totalCount + "/" + r.limit) : String(r.totalCount);

            row.style.cssText = [
                "display:flex", "align-items:center", "gap:10px",
                "padding:" + (compact ? "6px 9px" : "9px 11px"),
                "border-radius:12px", "margin-bottom:5px", "cursor:pointer", "transition:all 0.15s",
                "background:rgba(255,255,255,0.03)",
                "border:1px solid rgba(255,255,255,0.05)",
                "color:#e0e2ee",
                "font-weight:400",
                r.full ? "opacity:0.65;" : "",
            ].join(";");

            if (cfg.showRoomNumber !== false) {
                const num = document.createElement("span");
                num.textContent = (i + 1) + ".";
                num.style.cssText = "min-width:24px;color:#8f94ab;font-weight:900;font-size:12px;";
                row.appendChild(num);
            }

            const main = document.createElement("div");
            main.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
            const title = document.createElement("div");
            title.textContent = r.channelName;
            title.style.cssText = "font-weight:800;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
            main.appendChild(title);

            if (cfg.showRoleChips !== false) {
                const rolesLine = document.createElement("div");
                rolesLine.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;";
                const addRoleBadges = (person) => {
                    if (!person.roles || !person.roles.length) return;
                    person.roles.forEach(role => {
                        if (cfg.visibleRoles[role.id] === false) return;
                        const rb = document.createElement("span");
                        rb.textContent = role.emoji + " " + role.name;
                        rb.style.cssText = this._roleChipStyle(role, true);
                        rb.title = person.name + " — " + role.name;
                        rolesLine.appendChild(rb);
                    });
                };
                r.girls.forEach(addRoleBadges);
                r.boys.forEach(addRoleBadges);
                if (rolesLine.children.length) main.appendChild(rolesLine);
            }

            const sub = document.createElement("div");
            sub.textContent = names;
            sub.style.cssText = "font-size:11px;color:#8f94ab;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;";
            main.appendChild(sub);

            if (r.friendsCount > 0) {
                const friendsLine = document.createElement("div");
                friendsLine.textContent = "💚 " + r.friends.map(f => f.name).join(", ");
                friendsLine.style.cssText = "font-size:11px;color:#5fe0a8;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;";
                main.appendChild(friendsLine);
            }

            row.appendChild(main);

            const badges = document.createElement("div");
            badges.style.cssText = "display:flex;gap:5px;flex-shrink:0;align-items:center;";
            const makeBadge = (text, color, big) => {
                const b = document.createElement("span");
                b.textContent = text;
                b.style.cssText = "padding:" + (big ? "4px 10px" : "2px 8px") + ";border-radius:999px;font-size:" + (big ? "13px" : "10px") + ";font-weight:900;background:" + color + ";color:#fff;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.4);" + (big ? "border:1px solid rgba(255,255,255,0.35);" : "");
                return b;
            };

            if (r.friendsCount > 0) badges.appendChild(makeBadge("👥" + r.friendsCount, "#14b8a6", true));
            if (cfg.showGenderBadges !== false) {
                if (this._genderFilter.has("girl")) badges.appendChild(makeBadge("♀" + r.girlsCount, "#eb459e", true));
                if (this._genderFilter.has("boy")) badges.appendChild(makeBadge("♂" + r.boysCount, "#3b82f6", true));
            }
            badges.appendChild(makeBadge("👥" + limitStr, "#5865f2"));
            if (r.full) badges.appendChild(makeBadge("ПОЛНО", "#ed4245"));
            row.appendChild(badges);

            row.title = r.channelName + " | дев: " + r.girlsCount + " | парн: " + r.boysCount + " | всего: " + limitStr + (r.friendsCount ? " | друзей: " + r.friendsCount : "") + (r.full ? " | ПОЛНА" : "") + " | " + names;

            row.addEventListener("mouseenter", () => { row.style.background = "rgba(255,255,255,0.09)"; });
            row.addEventListener("mouseleave", () => { row.style.background = "rgba(255,255,255,0.03)"; });
            row.addEventListener("click", () => this._teleportToRoom(i));
            this._roomsBody.appendChild(row);
        });
    }

    // ================= LIFECYCLE =================
    start() {
        this._mountRoomsBox();
        this._onSwitch = () => {};
        try {
            const Dispatcher = this._getByKeys("subscribe", "unsubscribe");
            if (Dispatcher && Dispatcher.subscribe) {
                Dispatcher.subscribe("CHANNEL_SELECT", this._onSwitch);
                Dispatcher.subscribe("GUILD_SELECT", this._onSwitch);
            }
        } catch (e) {}
        this._observer = new MutationObserver(() => {
            if (this._roomsBox && !document.body.contains(this._roomsBox)) this._mountRoomsBox();
        });
        this._observer.observe(document.body, { childList: true, subtree: true });
        this._refreshRooms();
        this._refreshTimer = setInterval(() => this._refreshRooms(), this._config.refreshInterval || 5000);

        this._checkUpdate(true);
        this._updateCheckTimer = setInterval(() => this._checkUpdate(true), 6 * 60 * 60 * 1000);

        this._log("Plugin started (v2.2, always-open)");
    }

    stop() {
        if (this._refreshTimer) { clearInterval(this._refreshTimer); this._refreshTimer = null; }
        if (this._updateCheckTimer) { clearInterval(this._updateCheckTimer); this._updateCheckTimer = null; }
        if (this._roomsBox) { this._roomsBox.remove(); this._roomsBox = null; }
        if (this._filterModal) { this._filterModal.remove(); this._filterModal = null; }
        if (this._settingsModal) { this._settingsModal.remove(); this._settingsModal = null; }
        if (this._observer) { this._observer.disconnect(); this._observer = null; }
        this._updateBtn = null;
        try {
            const Dispatcher = this._getByKeys("subscribe", "unsubscribe");
            if (Dispatcher && Dispatcher.unsubscribe && this._onSwitch) {
                Dispatcher.unsubscribe("CHANNEL_SELECT", this._onSwitch);
                Dispatcher.unsubscribe("GUILD_SELECT", this._onSwitch);
            }
        } catch (e) {}
        this._saveConfig();
    }

    _refreshRooms() {
        try {
            this._rooms = this._collectRooms();
            this._renderGenderBar();
            this._renderRooms();
        } catch (e) { this._log("refreshRooms error: " + e.message); }
    }

    async _teleportToRoom(idx) {
        const visible = this._visibleRooms();
        if (idx < 0 || idx >= visible.length) return;
        const room = visible[idx];
        if (room.full) {
            this._toast("Комната " + room.channelName + " полна (" + room.totalCount + "/" + room.limit + "). Телепорт отменён.", "warning");
            return;
        }
        try {
            const VoiceStateStore = this._getStore("VoiceStateStore");
            const UserStore = this._getStore("UserStore");
            const me = UserStore && UserStore.getCurrentUser ? UserStore.getCurrentUser() : null;
            if (me && VoiceStateStore) {
                for (const fn of ["getVoiceState", "getState", "getVoiceStateForUser"]) {
                    if (typeof VoiceStateStore[fn] === "function") {
                        try {
                            const vs = VoiceStateStore[fn](room.guildId, me.id);
                            if (vs && vs.channelId === room.channelId) {
                                this._toast("Ты уже в этой комнате", "info");
                                return;
                            }
                        } catch (e) {}
                    }
                }
            }
        } catch (e) {}
        const now = Date.now();
        if (this._joining || (now - this._lastJoinAttempt) < (this._config.joinLockMs || 3000)) {
            this._toast("Подожди, идёт телепорт...", "info");
            return;
        }
        this._joining = true;
        this._lastJoinAttempt = now;
        try {
            const ok = await this._joinChannel(room.guildId, room.channelId);
            if (ok) {
                const name = room.girls.length ? room.girls[0].name : "девушка";
                this._toast("Телепорт выполнен — " + name + " (дев: " + room.girlsCount + ", парн: " + room.boysCount + ")", "success");
            } else {
                const fresh = this._collectRooms().find(r => r.channelId === room.channelId);
                if (fresh && fresh.full) this._toast("Не удалось: комната полна (" + fresh.totalCount + "/" + fresh.limit + ")", "warning");
                else this._toast("Не удалось зайти в канал", "error");
            }
        } finally {
            this._joining = false;
            this._refreshRooms();
        }
    }

    async _joinChannel(guildId, channelId) {
        const VoiceActions = this._getByKeys("selectVoiceChannel");
        const VoiceStateStore = this._getStore("VoiceStateStore");
        const UserStore = this._getStore("UserStore");
        const GuildStore = this._getStore("GuildStore");
        const currentUser = UserStore && UserStore.getCurrentUser ? UserStore.getCurrentUser() : null;
        const myId = currentUser ? currentUser.id : null;
        const isInChannel = () => {
            if (!myId || !VoiceStateStore) return false;
            for (const fn of ["getVoiceState", "getState", "getVoiceStateForUser"]) {
                if (typeof VoiceStateStore[fn] === "function") {
                    try { const vs = VoiceStateStore[fn](guildId, myId); if (vs && vs.channelId === channelId) return true; } catch (e) {}
                }
            }
            return false;
        };
        if (isInChannel()) return true;
        try {
            const selectedGuild = GuildStore && GuildStore.getSelectedGuildId ? GuildStore.getSelectedGuildId() : null;
            if (selectedGuild && selectedGuild !== guildId) {
                const GuildActions = this._getByKeys("selectGuild");
                if (GuildActions && typeof GuildActions.selectGuild === "function") {
                    GuildActions.selectGuild(guildId);
                    await new Promise(r => setTimeout(r, 400));
                }
            }
        } catch (e) {}
        const attempts = [];
        if (VoiceActions) {
            attempts.push(() => VoiceActions.selectVoiceChannel(channelId, null, true));
            attempts.push(() => VoiceActions.selectVoiceChannel(channelId, { force: true }));
            attempts.push(() => VoiceActions.selectVoiceChannel(channelId, undefined, true));
            attempts.push(() => VoiceActions.selectVoiceChannel(channelId));
            attempts.push(() => VoiceActions.selectVoiceChannel(channelId, guildId));
            attempts.push(() => VoiceActions.selectVoiceChannel(guildId, channelId));
            attempts.push(() => VoiceActions.selectVoiceChannel({ channelId, guildId, force: true }));
            attempts.push(() => VoiceActions.selectVoiceChannel({ channelId, force: true }));
            if (typeof VoiceActions.selectVoiceChannelWithVoiceState === "function") {
                attempts.push(() => VoiceActions.selectVoiceChannelWithVoiceState(channelId, guildId, true));
                attempts.push(() => VoiceActions.selectVoiceChannelWithVoiceState(channelId, true));
            }
            if (typeof VoiceActions.joinVoiceChannel === "function") {
                attempts.push(() => VoiceActions.joinVoiceChannel(guildId, channelId, true));
                attempts.push(() => VoiceActions.joinVoiceChannel(channelId, true));
            }
            if (typeof VoiceActions.joinChannel === "function") {
                attempts.push(() => VoiceActions.joinChannel(guildId, channelId, true));
                attempts.push(() => VoiceActions.joinChannel(channelId, true));
            }
        }
        for (let i = 0; i < attempts.length; i++) {
            try {
                const res = attempts[i]();
                if (res && typeof res.then === "function") { try { await res; } catch (e) {} }
            } catch (e) {}
            await new Promise(r => setTimeout(r, 450));
            if (isInChannel()) return true;
        }
        return isInChannel();
    }
};
