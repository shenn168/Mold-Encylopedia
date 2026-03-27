(function () {
  "use strict";

  // ===== State =====
  let currentFilter = "all";
  let currentSort = "name";
  let searchQuery = "";
  let darkMode = true;

  // ===== DOM Refs =====
  let grid, searchInput, clearBtn, filterBtns, sortSelect;
  let themeToggle, updateBtn, modal, modalBody, modalClose;
  let toast, filteredCountEl;

  // ===== Init =====
  function init() {
    grid = document.getElementById("grid");
    searchInput = document.getElementById("searchInput");
    clearBtn = document.getElementById("clearSearch");
    filterBtns = document.querySelectorAll(".filter-btn");
    sortSelect = document.getElementById("sortSelect");
    themeToggle = document.getElementById("themeToggle");
    updateBtn = document.getElementById("updateBtn");
    modal = document.getElementById("modal");
    modalBody = document.getElementById("modalBody");
    modalClose = document.getElementById("modalClose");
    toast = document.getElementById("toast");
    filteredCountEl = document.getElementById("filteredCount");

    loadTheme();
    renderGrid();
    bindEvents();
  }

  // ===== Theme =====
  function loadTheme() {
    var saved = localStorage.getItem("mold-theme");
    if (saved === "light") {
      darkMode = false;
      document.documentElement.setAttribute("data-theme", "light");
      themeToggle.textContent = "\u2600\uFE0F";
    } else {
      darkMode = true;
      document.documentElement.removeAttribute("data-theme");
      themeToggle.textContent = "\uD83C\uDF19";
    }
  }

  function toggleTheme() {
    darkMode = !darkMode;
    if (darkMode) {
      document.documentElement.removeAttribute("data-theme");
      themeToggle.textContent = "\uD83C\uDF19";
      localStorage.setItem("mold-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      themeToggle.textContent = "\u2600\uFE0F";
      localStorage.setItem("mold-theme", "light");
    }
  }

  // ===== Filtering =====
  function getFilteredData() {
    var data = MOLD_DATA.slice();

    // Search
    if (searchQuery) {
      var q = searchQuery.toLowerCase();
      data = data.filter(function (m) {
        return (
          m.name.toLowerCase().indexOf(q) !== -1 ||
          m.description.toLowerCase().indexOf(q) !== -1 ||
          m.habitat.toLowerCase().indexOf(q) !== -1 ||
          m.healthEffects.some(function (h) {
            return h.toLowerCase().indexOf(q) !== -1;
          }) ||
          m.mycotoxins.some(function (t) {
            return t.toLowerCase().indexOf(q) !== -1;
          }) ||
          m.riskLevel.toLowerCase().indexOf(q) !== -1 ||
          m.commonRegions.toLowerCase().indexOf(q) !== -1
        );
      });
    }

    // Filter
    if (currentFilter === "1") {
      data = data.filter(function (m) { return m.group === 1; });
    } else if (currentFilter === "2") {
      data = data.filter(function (m) { return m.group === 2; });
    } else if (currentFilter === "high") {
      data = data.filter(function (m) { return m.riskLevel === "high"; });
    } else if (currentFilter === "mycotoxin") {
      data = data.filter(function (m) { return m.producesMycotoxin; });
    }

    // Sort
    if (currentSort === "name") {
      data.sort(function (a, b) { return a.name.localeCompare(b.name); });
    } else if (currentSort === "name-desc") {
      data.sort(function (a, b) { return b.name.localeCompare(a.name); });
    } else if (currentSort === "prevalence") {
      data.sort(function (a, b) { return b.prevalence - a.prevalence; });
    } else if (currentSort === "risk") {
      var riskOrder = { high: 0, moderate: 1, low: 2 };
      data.sort(function (a, b) {
        return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
      });
    }

    return data;
  }

  // ===== Render Grid =====
  function renderGrid() {
    var data = getFilteredData();
    filteredCountEl.textContent = data.length;

    if (data.length === 0) {
      grid.innerHTML = '<div class="no-results">No species match your search or filter. Try adjusting your criteria.</div>';
      return;
    }

    var html = "";
    for (var i = 0; i < data.length; i++) {
      var m = data[i];
      html += '<div class="card" data-id="' + m.id + '">';
      html += '  <div class="card-header">';
      html += '    <span class="card-name">' + m.name + '</span>';
      html += '    <span class="card-group ' + (m.group === 1 ? "g1" : "g2") + '">Group ' + m.group + '</span>';
      html += '  </div>';
      html += '  <div class="card-meta">';
      html += '    <span class="card-risk risk-' + m.riskLevel + '">' + capitalize(m.riskLevel) + ' Risk</span>';
      if (m.producesMycotoxin) {
        html += '    <span class="card-tag">\u2623 Mycotoxin Producer</span>';
      }
      html += '    <span class="card-tag">' + m.healthEffects.length + ' health effects</span>';
      html += '  </div>';
      html += '  <div class="card-prevalence">';
      html += '    <div class="prev-label">';
      html += '      <span>Prevalence in US homes</span>';
      html += '      <span>' + m.prevalence + '%</span>';
      html += '    </div>';
      html += '    <div class="prev-bar-bg">';
      html += '      <div class="prev-bar" style="width: ' + m.prevalence + '%"></div>';
      html += '    </div>';
      html += '  </div>';
      html += '  <p class="card-desc">' + m.description + '</p>';
      html += '</div>';
    }

    grid.innerHTML = html;
  }

  // ===== Render Modal =====
  function openModal(id) {
    var m = null;
    for (var i = 0; i < MOLD_DATA.length; i++) {
      if (MOLD_DATA[i].id === id) {
        m = MOLD_DATA[i];
        break;
      }
    }
    if (!m) return;

    var groupLabel = m.group === 1 ? "Water Damage Indicator" : "Common Reference Species";
    var groupClass = m.group === 1 ? "g1" : "g2";
    var groupBg = m.group === 1 ? "rgba(255,107,107,0.15)" : "rgba(81,207,102,0.15)";
    var groupColor = m.group === 1 ? "var(--group1)" : "var(--group2)";

    var healthList = "";
    for (var h = 0; h < m.healthEffects.length; h++) {
      healthList += "<li>" + m.healthEffects[h] + "</li>";
    }

    var toxinSection = "";
    if (m.mycotoxins.length > 0) {
      var toxinList = "";
      for (var t = 0; t < m.mycotoxins.length; t++) {
        toxinList += "<li>" + m.mycotoxins[t] + "</li>";
      }
      toxinSection =
        '<div class="modal-section">' +
        "  <h3>Mycotoxins Produced</h3>" +
        "  <ul>" + toxinList + "</ul>" +
        "</div>";
    }

    var content =
      '<div class="modal-species-name">' + m.name + "</div>" +
      '<span class="modal-group-badge ' + groupClass + '" style="background: ' + groupBg + "; color: " + groupColor + '">' +
      "  Group " + m.group + " \u2014 " + groupLabel +
      "</span>" +
      '<div class="modal-stats-grid">' +
      '  <div class="modal-stat-box">' +
      '    <div class="modal-stat-val">' + m.prevalence + "%</div>" +
      '    <div class="modal-stat-label">Prevalence in US Homes</div>' +
      "  </div>" +
      '  <div class="modal-stat-box">' +
      '    <div class="modal-stat-val">' + m.meanConc + "</div>" +
      '    <div class="modal-stat-label">Mean Conc. (cells eq/mg dust)</div>' +
      "  </div>" +
      '  <div class="modal-stat-box">' +
      '    <div class="modal-stat-val" style="color: var(--risk-' + m.riskLevel + ')">' + capitalize(m.riskLevel) + "</div>" +
      '    <div class="modal-stat-label">Risk Level</div>' +
      "  </div>" +
      '  <div class="modal-stat-box">' +
      '    <div class="modal-stat-val">' + (m.producesMycotoxin ? "Yes \u2623" : "No") + "</div>" +
      '    <div class="modal-stat-label">Mycotoxin Producer</div>' +
      "  </div>" +
      "</div>" +
      '<div class="modal-section">' +
      "  <h3>Description</h3>" +
      "  <p>" + m.description + "</p>" +
      "</div>" +
      '<div class="modal-section">' +
      "  <h3>Common Habitat</h3>" +
      "  <p>" + m.habitat + "</p>" +
      "</div>" +
      '<div class="modal-section">' +
      "  <h3>Health Effects</h3>" +
      "  <ul>" + healthList + "</ul>" +
      "</div>" +
      toxinSection +
      '<div class="modal-section">' +
      "  <h3>Geographic Distribution</h3>" +
      "  <p>" + m.commonRegions + "</p>" +
      "</div>";

    modalBody.innerHTML = content;
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  // ===== Toast =====
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      toast.classList.add("hidden");
    }, 3000);
  }
  showToast._timer = null;

  // ===== Update Check (Placeholder) =====
  function checkForUpdates() {
    showToast("\uD83D\uDD04 Checking for updates...");

    // Placeholder: In production, fetch from a remote JSON URL
    // Example:
    // try {
    //   fetch("https://raw.githubusercontent.com/yourrepo/mold-data/main/moldData.json")
    //     .then(function(res) { return res.json(); })
    //     .then(function(newData) {
    //       if (newData.version > currentVersion) {
    //         MOLD_DATA.length = 0;
    //         Array.prototype.push.apply(MOLD_DATA, newData.species);
    //         renderGrid();
    //         showToast("Data updated successfully!");
    //       } else {
    //         showToast("Already up to date.");
    //       }
    //     })
    //     .catch(function() {
    //       showToast("Offline - using cached data.");
    //     });
    // } catch (e) {
    //   showToast("Offline - using cached data.");
    // }

    setTimeout(function () {
      showToast("\u2705 You are running the latest data (v1.0.0).");
    }, 1500);
  }

  // ===== Helpers =====
  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function debounce(fn, delay) {
    var timer = null;
    return function () {
      var context = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(context, args);
      }, delay);
    };
  }

  // ===== Bind Events =====
  function bindEvents() {
    // Search
    var debouncedSearch = debounce(function () {
      searchQuery = searchInput.value.trim();
      if (searchQuery.length > 0) {
        clearBtn.classList.add("visible");
      } else {
        clearBtn.classList.remove("visible");
      }
      renderGrid();
    }, 200);

    searchInput.addEventListener("input", debouncedSearch);

    clearBtn.addEventListener("click", function () {
      searchInput.value = "";
      searchQuery = "";
      clearBtn.classList.remove("visible");
      renderGrid();
      searchInput.focus();
    });

    // Filters
    for (var i = 0; i < filterBtns.length; i++) {
      filterBtns[i].addEventListener("click", function (e) {
        for (var j = 0; j < filterBtns.length; j++) {
          filterBtns[j].classList.remove("active");
        }
        e.currentTarget.classList.add("active");
        currentFilter = e.currentTarget.getAttribute("data-filter");
        renderGrid();
      });
    }

    // Sort
    sortSelect.addEventListener("change", function () {
      currentSort = sortSelect.value;
      renderGrid();
    });

    // Theme
    themeToggle.addEventListener("click", toggleTheme);

    // Update
    updateBtn.addEventListener("click", checkForUpdates);

    // Card click -> modal
    grid.addEventListener("click", function (e) {
      var card = e.target.closest(".card");
      if (card) {
        var id = parseInt(card.getAttribute("data-id"), 10);
        openModal(id);
      }
    });

    // Modal close
    modalClose.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) {
        closeModal();
      }
    });

    // Escape key
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeModal();
      }
    });
  }

  // ===== Start =====
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();