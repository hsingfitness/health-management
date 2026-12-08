/* ===================================
   health management
   Main JavaScript
=================================== */

// Wait until page loads
document.addEventListener("DOMContentLoaded", function () {
    /* --------------------------------
       Active Navigation Highlight
    -------------------------------- */
    const currentPath = window.location.pathname;
    const currentPage = currentPath.split("/").pop() || "index.html";

    // Replace legacy Education mega-menus with one direct Digital Store link.
    // This keeps older pages consistent without retaining the learning-platform navigation.
    document.querySelectorAll("nav li.dropdown").forEach(function (item) {
        const trigger = item.querySelector(":scope > a[href*='education.html']");
        const menu = item.querySelector(":scope > .education-mega-menu");
        if (!trigger || !menu) return;

        const listItem = document.createElement("li");
        const storeLink = document.createElement("a");
        storeLink.href = currentPath.includes("/fitness/") || currentPath.includes("/legal/")
            ? "../education.html"
            : "education.html";
        storeLink.textContent = "Digital Store";
        listItem.appendChild(storeLink);
        item.replaceWith(listItem);
    });

    // Give the Education dropdown one clearly named destination for the members' learning area.
    const educationMegaMenu = document.querySelector("nav .education-mega-menu");
    if (educationMegaMenu) {
        if (!educationMegaMenu.querySelector(".education-learning-resources-link")) {
            const learningResourcesLink = document.createElement("a");
            learningResourcesLink.className = "education-learning-resources-link";
            learningResourcesLink.href = currentPath.includes("/fitness/")
                ? "../education.html"
                : "education.html";
            learningResourcesLink.textContent = "Learning Resources";
            if (currentPage === "education.html") {
                learningResourcesLink.classList.add("active");
                learningResourcesLink.setAttribute("aria-current", "page");
            }
            educationMegaMenu.insertBefore(learningResourcesLink, educationMegaMenu.firstChild);
        }

        // Reuse an existing Healthy Kids World link or create it once.
        let kidsWorldLink = educationMegaMenu.querySelector(".education-kids-world-link") ||
            educationMegaMenu.querySelector('a[href$="healthy-kids-world.html"]');
        if (!kidsWorldLink) {
            kidsWorldLink = document.createElement("a");
            kidsWorldLink.href = currentPath.includes("/fitness/")
                ? "../healthy-kids-world.html"
                : "healthy-kids-world.html";
            kidsWorldLink.textContent = "Healthy Kids World";
            educationMegaMenu.appendChild(kidsWorldLink);
        }
        kidsWorldLink.classList.add("education-kids-world-link");
        if (currentPage === "healthy-kids-world.html") {
            kidsWorldLink.classList.add("active");
            kidsWorldLink.setAttribute("aria-current", "page");
        }

        // Nest the five health-learning subjects under Healthy Kids World.
        const kidsWorldLinkItem = educationMegaMenu.querySelector(".education-kids-world-link");
        if (kidsWorldLinkItem && !kidsWorldLinkItem.parentElement.classList.contains("education-menu-category")) {
            const category = document.createElement("div");
            category.className = "education-menu-category education-kids-world-category";
            const trigger = document.createElement("a");
            trigger.href = "#";
            trigger.textContent = "Healthy Kids World";
            trigger.setAttribute("aria-haspopup", "true");
            const submenu = document.createElement("div");
            submenu.className = "education-submenu";
            submenu.id = "healthy-kids-world-submenu";
            const overviewLink = document.createElement("a");
            overviewLink.href = currentPath.includes("/fitness/") ? "../healthy-kids-world.html" : "healthy-kids-world.html";
            overviewLink.textContent = "Overview";
            submenu.appendChild(overviewLink);
            const subjects = [
                ["Food Preservation & Safety Control", "healthy-kids-world-food-safety.html"],
                ["Oral Healthcare", "healthy-kids-world-oral-healthcare.html"],
                ["Body Systems", "healthy-kids-world-internal-detoxification.html"],
                ["Fitness", "healthy-kids-world-fitness.html"],
                ["Nutrition", "healthy-kids-world-nutrition.html"]
            ];
            subjects.forEach(([label, page]) => {
                const link = document.createElement("a");
                link.href = (currentPath.includes("/fitness/") ? "../" : "") + page;
                link.textContent = label;
                submenu.appendChild(link);
            });
            category.appendChild(trigger);
            category.appendChild(submenu);
            kidsWorldLinkItem.replaceWith(category);
        }

        // Remove the former top-level Education subject links; they now live under Healthy Kids World.
        educationMegaMenu.querySelectorAll('a[href^="education.html#"]').forEach(function (link) {
            link.remove();
        });
        const legacyFitness = educationMegaMenu.querySelector(".education-submenu-category");
        if (legacyFitness) legacyFitness.remove();
    }

    const navLinks = document.querySelectorAll("nav a");

    navLinks.forEach(function (link) {
        const href = link.getAttribute("href");

        if (!href || href === "#") {
            return;
        }

        const linkPage = href.split("/").pop();

        if (linkPage === currentPage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });

    if (["strength.html", "control.html", "power.html"].includes(currentPage)) {
        const fitnessLink = document.querySelector(".dropdown > a");

        if (fitnessLink) {
            fitnessLink.classList.add("active");
        }
    }

    /* --------------------------------
       Education dropdown and Fitness flyout
       Education opens the five direct subjects; Fitness opens a right-side submenu.
    -------------------------------- */
    const educationDropdown = document.querySelector("nav .dropdown");
    const educationToggle = educationDropdown && educationDropdown.querySelector(":scope > a");
    const educationMenu = educationDropdown && educationDropdown.querySelector(":scope > .education-mega-menu");

    if (educationDropdown && educationToggle && educationMenu) {
        educationMenu.id = educationMenu.id || "education-subject-menu";
        educationToggle.setAttribute("role", "button");
        educationToggle.setAttribute("aria-haspopup", "true");
        educationToggle.setAttribute("aria-controls", educationMenu.id);
        educationToggle.setAttribute("aria-expanded", "false");

        const activateOnSpace = function (element) {
            element.addEventListener("keydown", function (event) {
                if (event.key === " ") {
                    event.preventDefault();
                    element.click();
                }
            });
        };

        activateOnSpace(educationToggle);

        const closeFitnessFlyout = function () {
            educationMenu.querySelectorAll(".education-menu-category.is-open, .education-submenu-category.is-open").forEach(function (item) {
                item.classList.remove("is-open");
                const trigger = item.querySelector(":scope > a");
                if (trigger) trigger.setAttribute("aria-expanded", "false");
            });
        };

        educationToggle.addEventListener("click", function (event) {
            event.preventDefault();
            const isOpen = educationDropdown.classList.toggle("is-open");
            educationToggle.setAttribute("aria-expanded", String(isOpen));
            if (!isOpen) closeFitnessFlyout();
        });

        educationMenu.querySelectorAll(".education-menu-category > a, .education-submenu-category > a").forEach(function (trigger, index) {
            trigger.setAttribute("role", "button");
            trigger.setAttribute("aria-haspopup", "true");
            if (!trigger.nextElementSibling.id) {
                trigger.nextElementSibling.id = "education-submenu-options-" + (index + 1);
            }
            trigger.setAttribute("aria-controls", trigger.nextElementSibling.id);
            trigger.setAttribute("aria-expanded", "false");
            activateOnSpace(trigger);
            trigger.addEventListener("click", function (event) {
                event.preventDefault();
                const item = trigger.parentElement;
                const willOpen = !item.classList.contains("is-open");
                closeFitnessFlyout();
                if (willOpen) {
                    item.classList.add("is-open");
                    trigger.setAttribute("aria-expanded", "true");
                }
            });
        });

        document.addEventListener("click", function (event) {
            if (!educationDropdown.contains(event.target)) {
                educationDropdown.classList.remove("is-open");
                educationToggle.setAttribute("aria-expanded", "false");
                closeFitnessFlyout();
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && educationDropdown.classList.contains("is-open")) {
                educationDropdown.classList.remove("is-open");
                educationToggle.setAttribute("aria-expanded", "false");
                closeFitnessFlyout();
                educationToggle.focus();
            }
        });
    }

    /* --------------------------------
       Smooth Scrolling
    -------------------------------- */
    const scrollLinks = document.querySelectorAll('a[href^="#"]');

    scrollLinks.forEach(function (link) {
        link.addEventListener("click", function (event) {
            const targetSelector = this.getAttribute("href");

            if (!targetSelector || targetSelector === "#") {
                return;
            }

            const target = document.querySelector(targetSelector);

            if (target) {
                event.preventDefault();
                const reduceMotion = window.matchMedia &&
                    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                target.scrollIntoView({
                    behavior: reduceMotion ? "auto" : "smooth"
                });
            }
        });
    });

    /* --------------------------------
       Fade-in Animation
    -------------------------------- */
    const sections = document.querySelectorAll("section");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("show");
                    }
                });
            },
            {
                threshold: 0.15
            }
        );

        sections.forEach(function (section) {
            observer.observe(section);
        });
    }

    /* --------------------------------
       Mobile Nav Toggle
    -------------------------------- */
    const navToggle = document.querySelector(".nav-toggle");
    const mainNav = document.querySelector("header nav");

    if (navToggle && mainNav) {
        // Connect the menu button to the navigation landmark for assistive technology.
        mainNav.id = mainNav.id || "primary-navigation";
        navToggle.setAttribute("aria-controls", mainNav.id);

        navToggle.addEventListener("click", function () {
            const isOpen = mainNav.classList.toggle("nav-open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
        });

        mainNav.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                // Keep the mobile navigation open while the user moves through menu levels.
                if (link.matches("nav .dropdown > a") ||
                    (link.parentElement && (link.parentElement.classList.contains("education-menu-category") || link.parentElement.classList.contains("education-submenu-category")))) {
                    return;
                }
                mainNav.classList.remove("nav-open");
                navToggle.setAttribute("aria-expanded", "false");
            });
        });

        document.addEventListener("click", function (event) {
            if (!mainNav.classList.contains("nav-open")) return;
            if (mainNav.contains(event.target) || navToggle.contains(event.target)) return;
            mainNav.classList.remove("nav-open");
            navToggle.setAttribute("aria-expanded", "false");
        });

        document.addEventListener("keydown", function (event) {
            if (event.key !== "Escape" || !mainNav.classList.contains("nav-open")) return;
            mainNav.classList.remove("nav-open");
            navToggle.setAttribute("aria-expanded", "false");
            navToggle.focus();
        });
    }

});