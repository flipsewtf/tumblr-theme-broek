/*!
 * UI
   Broek Tumblr Theme by
 * @mournstera | mournstera.tumblr.com
 */

// -------------------- TOOLTIPS --------------------

(function () {
    'use strict';

    const NOTES_SELECTOR = 'ol.notes';
    const NOWRAP_CONTAINER = 'tooltip-nowrap';
    const PADDING = 12;
    const MAX_WIDTH = 280;
    const H_OFFSET = 8;
    const V_OFFSET = 6;
    const SCROLLBAR_WIDTH = 16;

    const tooltip = document.createElement('div');
    tooltip.className = 'custom-tooltip';
    document.body.appendChild(tooltip);

    let activeEl = null;

    function dismissTooltip() {
        tooltip.classList.remove('is-active');
        tooltip.style.visibility = 'hidden';
        activeEl = null;
    }

    function bind(el) {
        el.addEventListener('mouseover', onEnter);
        el.addEventListener('mouseout', onLeave);
        el.addEventListener('mousemove', onMove);
    }

    function scanNode(node) {
        if (!(node instanceof HTMLElement)) return;
        if (node.hasAttribute('title') || node.hasAttribute('data-tooltip')) bind(node);
        node.querySelectorAll?.('[title],[data-tooltip]').forEach(bind);
    }

    window.bindTooltipNode = scanNode;

    function onEnter(event) {
        const el = event.currentTarget;
        const text = el.getAttribute('data-tooltip') || el.getAttribute('title');
        if (!text) return;

        activeEl = el;

        if (el.hasAttribute('title')) {
            el.dataset.title = text;
            el.removeAttribute('title');
        }

        tooltip.textContent = text;

        if (el.closest(`.${NOWRAP_CONTAINER}`)) {
            tooltip.classList.add('nowrap-tooltip');
        } else {
            tooltip.classList.remove('nowrap-tooltip');
        }

        tooltip.classList.add('is-active');
        onMove(event);
    }

    function onMove(event) {
        if (!activeEl) return;

        const viewportWidth = document.documentElement.clientWidth;

        tooltip.style.left = '-9999px';
        tooltip.style.top = '0px';
        tooltip.style.visibility = 'hidden';
        tooltip.style.maxWidth = '';

        if (!tooltip.classList.contains('nowrap-tooltip')) {
            tooltip.style.maxWidth = Math.min(MAX_WIDTH, viewportWidth - 2 * PADDING) + 'px';
        }

        tooltip.classList.add('is-active');

        const rect = tooltip.getBoundingClientRect();
        const isNowrap = tooltip.classList.contains('nowrap-tooltip');

        tooltip.style.position = isNowrap ? 'fixed' : 'absolute';

        let left = (isNowrap ? event.clientX : event.pageX) + PADDING + H_OFFSET;
        let top = (isNowrap ? event.clientY : event.pageY) - rect.height - PADDING - V_OFFSET;

        if (event.clientY - rect.height - PADDING - V_OFFSET < PADDING) {
            top = (isNowrap ? event.clientY : event.pageY) + PADDING + V_OFFSET * 3;
        }

        if (left + rect.width + PADDING > (isNowrap ? viewportWidth : window.scrollX + viewportWidth)) {
            const gutterOffset = isNowrap ? SCROLLBAR_WIDTH : 0;
            left = (isNowrap ? 0 : window.scrollX) + viewportWidth - gutterOffset - rect.width - PADDING;
        }

        if (left < (isNowrap ? 0 : window.scrollX) + PADDING) {
            left = (isNowrap ? 0 : window.scrollX) + PADDING;
        }

        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
        tooltip.style.visibility = 'visible';
    }

    function onLeave(event) {
        const el = event.currentTarget;

        if (el.dataset.title) {
            el.setAttribute('title', el.dataset.title);
            delete el.dataset.title;
        }

        dismissTooltip();
    }

    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            mutation.addedNodes.forEach(scanNode);
        }
    });

    function initNotesObserver() {
        const notes = document.querySelector(NOTES_SELECTOR);
        if (!notes) return false;

        scanNode(notes);
        observer.observe(notes, { childList: true, subtree: true });

        return true;
    }

    if (!initNotesObserver()) {
        const MAX_NOTES_CHECKS = 20;
        let notesChecks = 0;

        const timer = setInterval(() => {
            notesChecks += 1;

            if (initNotesObserver() || notesChecks >= MAX_NOTES_CHECKS) {
                clearInterval(timer);
            }
        }, 300);
    }

    scanNode(document.body);

    const tooltipObserver = new MutationObserver((mutations) => {
        mutations.forEach((m) => {
            if (m.type === 'attributes' && m.attributeName === 'data-tooltip') {
                if (activeEl && m.target === activeEl) {
                    tooltip.textContent = activeEl.getAttribute('data-tooltip') || '';
                }
            }
        });
    });

    tooltipObserver.observe(document.body, {
        subtree: true,
        attributes: true,
        attributeFilter: ['data-tooltip'],
    });

    document.addEventListener('mousedown', dismissTooltip);
    document.addEventListener('mouseleave', dismissTooltip);
})();

// -------------------- THEME MODE --------------------
// localStorage inside <head>

(() => {
    const buttons = document.querySelectorAll('.theme-toggle');
    if (!buttons.length) return;

    const root = document.documentElement;
    const storageKey = 'theme-mode';
    const order = ['light', 'system', 'dark'];

    const getStoredMode = () => localStorage.getItem(storageKey) || 'system';
    const getSystemTheme = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    const resolveTheme = (mode) => {
        if (mode === 'system') return getSystemTheme();
        return mode;
    };

    const getTooltipText = (mode) => {
        if (mode === 'system') return 'System theme';
        return mode === 'dark' ? 'Dark theme' : 'Light theme';
    };

    const applyTheme = (mode) => {
        const theme = resolveTheme(mode);

        root.classList.add('no-transition');
        root.setAttribute('data-theme', theme);
        root.setAttribute('data-theme-mode', mode);

        buttons.forEach((btn) => {
            btn.setAttribute('aria-label', getTooltipText(mode));
            btn.setAttribute('data-tooltip', getTooltipText(mode));
        });

        setTimeout(() => {
            root.classList.remove('no-transition');
        }, 50);
    };

    const setMode = (mode) => localStorage.setItem(storageKey, mode);

    let mode = getStoredMode();
    applyTheme(mode);

    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const currentIndex = order.indexOf(getStoredMode());
            const next = order[(currentIndex + 1) % order.length];

            setMode(next);
            applyTheme(next);
        });
    });

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (getStoredMode() === 'system') {
            applyTheme('system');
        }
    });
})();

// -------------------- SCROLL TO TOP --------------------

const html = document.documentElement;
const scrollButton = document.querySelector('.scroll-to-top');

if (scrollButton) {
    function updateScrollButton() {
        const isVisible = html.scrollTop > 30;

        scrollButton.classList.toggle('visible', isVisible);
        scrollButton.setAttribute('aria-hidden', String(!isVisible));
        scrollButton.inert = !isVisible;
    }

    document.addEventListener('scroll', updateScrollButton, { passive: true });
    updateScrollButton();

    scrollButton.addEventListener('click', function () {
        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        });
    });
}

// -------------------- POST TAGS --------------------

document.addEventListener('DOMContentLoaded', () => {
    // -------------------- BEHIND TOGGLE

    if (
        document.documentElement.classList.contains('tags--hidden') &&
        !document.documentElement.classList.contains('permalink_page')
    ) {
        const toggleTagsElements = document.querySelectorAll('.controls__tag');

        toggleTagsElements.forEach((button) => {
            const article = button.closest('article');
            const tagsContainer = article?.querySelector('.tags-wrapper');
            if (!tagsContainer) return;

            tagsContainer.inert = true;

            button.addEventListener('click', () => {
                const isOpen = button.getAttribute('aria-expanded') === 'true';

                if (isOpen) {
                    if (tagsContainer.contains(document.activeElement)) {
                        button.focus();
                    }

                    tagsContainer.style.maxHeight = `${tagsContainer.scrollHeight}px`;
                    tagsContainer.inert = true;

                    setTimeout(() => {
                        tagsContainer.style.maxHeight = '0px';
                    }, 10);
                } else {
                    tagsContainer.inert = false;
                    tagsContainer.style.maxHeight = `${tagsContainer.scrollHeight}px`;
                }

                button.classList.toggle('active', !isOpen);
                button.setAttribute('aria-expanded', String(!isOpen));
                button.setAttribute('data-tooltip', isOpen ? 'Show Tags' : 'Hide Tags');
            });
        });
    }

    // -------------------- TAGS TRUNCATED

    if (
        document.documentElement.classList.contains('tags--truncated') &&
        !document.documentElement.classList.contains('permalink_page')
    ) {
        const maxVisibleTags = 4;
        const containers = document.querySelectorAll('.tags--truncated .tags-wrapper .tags');

        containers.forEach((tagsContainer) => {
            const tags = [...tagsContainer.querySelectorAll('a')];

            if (tags.length > maxVisibleTags) {
                tags.forEach((tag, index) => {
                    tag.style.display = index < maxVisibleTags ? 'inline' : 'none';
                });

                const lastVisibleTag = tags[maxVisibleTags - 1];
                const firstHiddenTag = tags[maxVisibleTags];

                lastVisibleTag.classList.add('ellipsis');

                const expandButton = document.createElement('button');
                expandButton.type = 'button';
                expandButton.className = 'expand';
                expandButton.append('See all');

                const hiddenText = document.createElement('span');
                hiddenText.className = 'sr-only';
                hiddenText.textContent = ' tags';
                expandButton.appendChild(hiddenText);

                expandButton.addEventListener('click', () => {
                    tags.forEach((tag) => {
                        tag.style.display = 'inline';
                    });

                    lastVisibleTag.classList.remove('ellipsis');
                    expandButton.remove();

                    firstHiddenTag.focus();
                });

                tagsContainer.appendChild(expandButton);
            } else {
                tags.forEach((tag) => {
                    tag.style.display = 'inline';
                });
            }
        });
    }
});

// -------------------- FORMAT NOTE COUNTS --------------------

document.querySelectorAll('.notecount').forEach((el) => {
    const rawNumber = el.textContent.trim().replace(/,/g, '').match(/\d+/);
    if (!rawNumber) return;
    const count = parseInt(rawNumber[0], 10);
    if (isNaN(count)) return;
    function formatNumber(n) {
        if (n >= 1_000_000) return `${Math.floor(n / 1_000_000)}m`;
        if (n >= 1_000) return `${Math.floor(n / 1_000)}k`;
        return n.toString();
    }
    const formattedCount = formatNumber(count);
    el.textContent = el.classList.contains('has-label')
        ? `${formattedCount} ${count === 1 ? 'note' : 'notes'}`
        : formattedCount;
});

// -------------------- LIKE CONTROL --------------------
// Updates aria and tooltip

document.querySelectorAll('.controls__like').forEach((likeControl) => {
    const likeWidget = likeControl.querySelector('.like_button');
    const status = likeControl.querySelector('.like-status');

    if (!likeWidget || !status) return;

    let previousLiked = likeWidget.classList.contains('liked');

    const updateLike = () => {
        const liked = likeWidget.classList.contains('liked');
        const iframe = likeWidget.querySelector('iframe');

        if (iframe) {
            iframe.title = liked ? 'Unlike post' : 'Like post';
        }

        likeControl.dataset.tooltip = liked ? 'Unlike post' : 'Like post';

        if (liked !== previousLiked) {
            status.textContent = liked ? 'Post liked.' : 'Like removed.';
            previousLiked = liked;
        }
    };

    updateLike();

    const observer = new MutationObserver(updateLike);
    observer.observe(likeWidget, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        subtree: true,
    });
});

// ****************************************************************************
// ************************* BROEK THEME SPECIFIC UI **************************

// -------------------- LUCIDE ICONS --------------------

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLucideIcons);
} else {
    initLucideIcons();
}

async function initLucideIcons() {
    const iconElements = [...document.querySelectorAll('[data-lucide]')];

    const normalizeName = (value) => value.trim().toLowerCase().replace(/\s+/g, '-');

    const iconNames = [
        ...new Set(iconElements.map((el) => normalizeName(el.getAttribute('data-lucide') || '')).filter(Boolean)),
    ];

    const iconCache = new Map();

    await Promise.all(
        iconNames.map(async (name) => {
            try {
                const response = await fetch(`https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/${name}.svg`);

                if (response.ok) {
                    iconCache.set(name, await response.text());
                } else {
                    console.warn(`Lucide icon not found: ${name}`);
                }
            } catch (error) {
                console.warn(`Could not load Lucide icon: ${name}`, error);
            }
        }),
    );

    iconElements.forEach((el) => {
        if (!el.hasAttribute('aria-hidden')) {
            el.setAttribute('aria-hidden', 'true');
        }

        const name = normalizeName(el.getAttribute('data-lucide') || '');
        const svg = iconCache.get(name);

        if (svg) {
            el.innerHTML = svg;
            el.querySelector('svg')?.setAttribute('aria-hidden', 'true');
        }
    });
}

// -------------------- LIKE WIGGLE --------------------

document.querySelectorAll('.controls__like').forEach((likeBtn) => {
    const likeDiv = likeBtn.querySelector('.like_button');
    const icon = likeBtn.querySelector('.controls__icon-like');
    if (!likeDiv || !icon) return;

    let prevLiked = likeDiv.classList.contains('liked');

    icon.addEventListener('animationend', (event) => {
        if (event.animationName === 'like-anim') {
            icon.classList.remove('is-wiggling');
        }
    });

    const observer = new MutationObserver(() => {
        const isLiked = likeDiv.classList.contains('liked');

        if (isLiked && !prevLiked && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            icon.classList.remove('is-wiggling');
            void icon.offsetWidth;
            icon.classList.add('is-wiggling');
        }

        prevLiked = isLiked;
    });

    observer.observe(likeDiv, {
        attributes: true,
        attributeFilter: ['class'],
    });
});

// -------------------- TUMBLR CONTROLS --------------------

(() => {
    'use strict';

    function initTumblrControls() {
        const controls = document.querySelector('button.tumblr-controls');
        if (!controls) return;

        const getIframes = () => [
            ...document.querySelectorAll('iframe.tmblr-iframe--unified-controls[name="unified-controls"]'),
        ];

        function syncIframes() {
            const expanded = controls.classList.contains('pressed');

            getIframes().forEach((iframe) => {
                iframe.classList.toggle('pressed', expanded);
                iframe.inert = !expanded;
                iframe.setAttribute('aria-hidden', String(!expanded));
            });
        }

        function setExpanded(expanded) {
            const label = expanded ? 'Close Tumblr controls' : 'Open Tumblr controls';

            controls.classList.toggle('pressed', expanded);
            controls.setAttribute('aria-expanded', String(expanded));
            controls.setAttribute('data-tooltip', label);

            syncIframes();

            const tooltipEl = document.querySelector('.custom-tooltip');
            if (tooltipEl?.classList.contains('is-active')) {
                tooltipEl.textContent = label;
            }
        }

        setExpanded(controls.classList.contains('pressed'));

        controls.addEventListener('click', (event) => {
            const expanded = !controls.classList.contains('pressed');
            setExpanded(expanded);

            if (expanded && event.detail === 0) {
                requestAnimationFrame(() => {
                    getIframes()[0]?.focus({ preventScroll: true });
                });
            }
        });

        const observer = new MutationObserver(syncIframes);
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTumblrControls, {
            once: true,
        });
    } else {
        initTumblrControls();
    }
})();

// -------------------- FEATURED TAGS --------------------

(() => {
    const root = document.documentElement;

    if (!root.classList.contains('featured-tags--outside') && !root.classList.contains('featured-tags--inline')) {
        return;
    }

    const blog = window.blogName;
    if (!blog) return;

    const featuredTags = document.querySelectorAll('.featured-tag-link[href*="/tagged/"]');
    const THROTTLE_MS = 100;

    function getScript(scriptUrl, callback, errorCallback) {
        const script = document.createElement('script');
        script.src = scriptUrl;
        script.onload = callback;
        script.onerror = errorCallback;
        document.body.appendChild(script);
    }

    function fetchTagCount(tag) {
        const tagged = tag.href.split('/tagged/')[1] || 'unknown';
        const totalSpan = tag.querySelector('.total');
        const tagUrl = `https://${blog}.tumblr.com/api/read/json?tagged=${tagged}`;

        function onErrors() {
            const nameSpan = tag.querySelector('.tagname');
            if (nameSpan) nameSpan.textContent = `${tagged} not found`;
            if (totalSpan) totalSpan.textContent = '';
        }

        function onLoad() {
            const tagData = window.tumblr_api_read;

            if (tagData && tagData['posts-total'] !== undefined) {
                if (totalSpan) {
                    totalSpan.textContent = `(${tagData['posts-total']})`;
                }
            } else {
                onErrors();
            }
        }

        getScript(tagUrl, onLoad, onErrors);
    }

    featuredTags.forEach((tag, i) => {
        setTimeout(() => fetchTagCount(tag), i * THROTTLE_MS);
    });
})();

// -------------------- CURRENT PAGE --------------------

const normalizePath = (path) => path.replace(/\/+$/, '') || '/';
const normalizeTagPath = (path) => normalizePath(path.replace(/\/page\/\d+\/?$/, ''));

const currentPath = normalizePath(location.pathname);
const currentIsTagPage = /^\/tagged(?:\/|$)/.test(currentPath);

document.querySelectorAll('nav.links-main a, nav.featured-tags a').forEach((link) => {
    link.removeAttribute('aria-current');

    if (link.origin !== location.origin) return;

    const linkPath = normalizePath(link.pathname);
    const isExactMatch = linkPath === currentPath;
    const isSameTag =
        currentIsTagPage &&
        /^\/tagged(?:\/|$)/.test(linkPath) &&
        normalizeTagPath(linkPath) === normalizeTagPath(currentPath);

    if (isExactMatch || isSameTag) {
        link.setAttribute('aria-current', 'page');
    }
});

// -------------------- NAV MARKER --------------------

(() => {
    const nav = document.querySelector('nav.links-main');
    if (!nav) return;

    const links = [...nav.querySelectorAll('a')];
    if (!links.length) return;

    const featuredTagsActive = document.documentElement.classList.contains('featured-tags--active');

    const normalizePath = (path) => path.replace(/\/page\/\d+\/?$/, '').replace(/\/+$/, '') || '/';

    function getCurrentLink() {
        const currentPath = normalizePath(location.pathname);

        return (
            links.find((link) => {
                if (!link.matches('[aria-current="page"]')) return false;
                if (!link.getClientRects().length) return false;

                const url = new URL(link.href, location.href);
                const isTagLink = /\/tagged(?:\/|$)/.test(url.pathname);

                return !(featuredTagsActive && isTagLink);
            }) ||
            links.find((link) => {
                if (!link.getClientRects().length) return false;

                const url = new URL(link.href, location.href);
                if (url.origin !== location.origin) return false;

                const isTagLink = /\/tagged(?:\/|$)/.test(url.pathname);
                if (featuredTagsActive && isTagLink) return false;

                return normalizePath(url.pathname) === currentPath;
            }) ||
            null
        );
    }

    function moveTo(link) {
        if (!link) {
            nav.classList.remove('has-marker');
            nav.style.removeProperty('--marker-y');
            nav.style.removeProperty('--marker-h');
            return;
        }

        const style = getComputedStyle(link);
        const marginTop = parseFloat(style.marginTop) || 0;
        const marginBottom = parseFloat(style.marginBottom) || 0;

        nav.style.setProperty('--marker-y', `${link.offsetTop - marginTop}px`);
        nav.style.setProperty('--marker-h', `${link.offsetHeight + marginTop + marginBottom}px`);
        nav.classList.add('has-marker');
    }

    const rest = () => moveTo(getCurrentLink());

    links.forEach((link) => {
        link.addEventListener('mouseenter', () => moveTo(link));
        link.addEventListener('focus', () => moveTo(link));
    });

    nav.addEventListener('mouseleave', rest);
    nav.addEventListener('focusout', (event) => {
        if (!nav.contains(event.relatedTarget)) rest();
    });

    new ResizeObserver(rest).observe(nav);
    rest();

    requestAnimationFrame(() => nav.classList.add('marker-ready'));
})();

// -------------------- UPDATE TAB --------------------

(() => {
    const updateToggle = document.querySelector('.update-toggle');
    const updateContent = document.querySelector('#update-content');

    if (!updateToggle || !updateContent) return;

    function setOpen(isOpen) {
        updateContent.hidden = !isOpen;
        updateToggle.setAttribute('aria-expanded', String(isOpen));

        const label = isOpen ? 'Hide updates' : 'Show updates';
        updateToggle.setAttribute('data-tooltip', label);
    }

    updateToggle.addEventListener('click', () => {
        const isOpen = updateToggle.getAttribute('aria-expanded') !== 'true';
        setOpen(isOpen);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || updateToggle.getAttribute('aria-expanded') !== 'true') {
            return;
        }

        setOpen(false);
        updateToggle.focus();
    });
})();
