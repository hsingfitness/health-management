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
    const navLinks = document.querySelectorAll("nav a");

    navLinks.forEach(function (link) {
        const href = link.getAttribute("href");

        if (!href || href === "#") {
            return;
        }

        const linkPage = href.split("/").pop();

        if (linkPage === currentPage) {
            link.classList.add("active");
        }
    });

    if (["strength.html", "control.html", "power.html"].includes(currentPage)) {
        const fitnessLink = document.querySelector(".dropdown > a");

        if (fitnessLink) {
            fitnessLink.classList.add("active");
        }
    }

    /* --------------------------------
       Education cascading navigation
       Menu levels open on click; only final topic links navigate.
    -------------------------------- */
    const educationDropdown = document.querySelector("nav .dropdown");
    const educationToggle = educationDropdown && educationDropdown.querySelector(":scope > a");
    const educationMenu = educationDropdown && educationDropdown.querySelector(":scope > .education-mega-menu");

    if (educationDropdown && educationToggle && educationMenu) {
        educationToggle.setAttribute("role", "button");
        educationToggle.setAttribute("aria-haspopup", "true");
        educationToggle.setAttribute("aria-expanded", "false");

        educationToggle.addEventListener("click", function (event) {
            event.preventDefault();
            const isOpen = educationDropdown.classList.toggle("is-open");
            educationToggle.setAttribute("aria-expanded", String(isOpen));
            if (!isOpen) {
                educationMenu.querySelectorAll(".education-menu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const trigger = item.querySelector(":scope > a");
                    if (trigger) trigger.setAttribute("aria-expanded", "false");
                });
                educationMenu.querySelectorAll(".education-submenu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const nestedTrigger = item.querySelector(":scope > a");
                    if (nestedTrigger) nestedTrigger.setAttribute("aria-expanded", "false");
                });
                educationMenu.querySelectorAll(".education-fitness-disclosure[open]").forEach(function (item) {
                    item.removeAttribute("open");
                });
            }
        });

        // Fitness is a peer item inside the Public Health submenu.
        educationMenu.querySelectorAll(".education-submenu-category > a").forEach(function (trigger) {
            trigger.setAttribute("role", "button");
            trigger.setAttribute("aria-haspopup", "true");
            trigger.setAttribute("aria-expanded", "false");
            trigger.addEventListener("click", function (event) {
                event.preventDefault();
                const item = trigger.parentElement;
                const willOpen = !item.classList.contains("is-open");
                item.parentElement.querySelectorAll(".education-submenu-category.is-open").forEach(function (other) {
                    other.classList.remove("is-open");
                    const otherTrigger = other.querySelector(":scope > a");
                    if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
                });
                if (willOpen) {
                    item.classList.add("is-open");
                    trigger.setAttribute("aria-expanded", "true");
                }
            });
        });

        educationMenu.querySelectorAll(".education-menu-category > a").forEach(function (trigger) {
            trigger.setAttribute("role", "button");
            trigger.setAttribute("aria-haspopup", "true");
            trigger.setAttribute("aria-expanded", "false");
            trigger.addEventListener("click", function (event) {
                event.preventDefault();
                const category = trigger.parentElement;
                const willOpen = !category.classList.contains("is-open");
                educationMenu.querySelectorAll(".education-menu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const otherTrigger = item.querySelector(":scope > a");
                    if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
                });
                if (willOpen) {
                    category.classList.add("is-open");
                    trigger.setAttribute("aria-expanded", "true");
                }
                educationMenu.querySelectorAll(".education-submenu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const nestedTrigger = item.querySelector(":scope > a");
                    if (nestedTrigger) nestedTrigger.setAttribute("aria-expanded", "false");
                });
            });
        });

        document.addEventListener("click", function (event) {
            if (!educationDropdown.contains(event.target)) {
                educationDropdown.classList.remove("is-open");
                educationToggle.setAttribute("aria-expanded", "false");
                educationMenu.querySelectorAll(".education-menu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const trigger = item.querySelector(":scope > a");
                    if (trigger) trigger.setAttribute("aria-expanded", "false");
                });
                educationMenu.querySelectorAll(".education-submenu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const nestedTrigger = item.querySelector(":scope > a");
                    if (nestedTrigger) nestedTrigger.setAttribute("aria-expanded", "false");
                });
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                educationDropdown.classList.remove("is-open");
                educationToggle.setAttribute("aria-expanded", "false");
                educationMenu.querySelectorAll(".education-menu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const trigger = item.querySelector(":scope > a");
                    if (trigger) trigger.setAttribute("aria-expanded", "false");
                });
                educationMenu.querySelectorAll(".education-submenu-category.is-open").forEach(function (item) {
                    item.classList.remove("is-open");
                    const nestedTrigger = item.querySelector(":scope > a");
                    if (nestedTrigger) nestedTrigger.setAttribute("aria-expanded", "false");
                });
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
                target.scrollIntoView({
                    behavior: "smooth"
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
        navToggle.addEventListener("click", function () {
            const isOpen = mainNav.classList.toggle("nav-open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
        });

        mainNav.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                // Keep the mobile navigation open while the user moves through menu levels.
                if (link.matches("nav .dropdown > a") ||
                    (link.parentElement && link.parentElement.classList.contains("education-menu-category"))) {
                    return;
                }
                // Close only after a final topic link is selected.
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
    }

    /* --------------------------------
       Contact Form Validation
    -------------------------------- */
    const form = document.querySelector("form");

    if (form) {
        form.addEventListener("submit", function (event) {
            const email = document.getElementById("email");

            if (email && !email.value.includes("@")) {
                event.preventDefault();
                alert("Please enter a valid email address.");
            }
        });
    }
});
