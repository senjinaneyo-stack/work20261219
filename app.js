/**
 * 정덕초 AI·에듀테크 활용 약속 — 앱 동작 (app.js)
 * - 이름·서명·진행 상황은 어디에도 저장하거나 전송하지 않습니다.
 *   (localStorage / sessionStorage / cookie / 서버 통신 일체 없음)
 * - 모든 내용은 content.js에서 읽어 옵니다.
 */

(function () {
  "use strict";

  const C = window.APP_CONTENT;
  const appStage = document.getElementById("app-stage");
  const bgImageEl = document.getElementById("bg-image");
  const screenRoot = document.getElementById("screen-root");

  // 배경 그림 경로 적용 (상대 경로 유지)
  if (C.background && C.background.image) {
    bgImageEl.src = C.background.image;
  }

  // 메모리 안에서만 유지되는 상태 (새로고침하면 초기화)
  const state = {
    view: "start", // start | hub | comic | comics | explain | mission | missions | promise | badge | certificate | stickers
    activeValueId: null,
    comicIndex: 0,
    comicReturnView: null, // "comics" when opened from 만화 모아보기 (does not affect badges/progress)
    missionReturnView: null, // "missions" when opened from 미션 모아보기 (does not affect badges/progress)
    earned: {}, // { agency: true, ... }
    checks: {}, // { agency: [true, false, false], ... }
    missionState: {}, // { agency: ... }
    missionArchiveState: {}, // isolated preview state for 미션 모아보기
    studentName: "",
    signatureDataUrl: "",
    downloadMessage: "",
    stickerMessage: ""
  };

  let comicTimerId = null;
  let comicAudio = null;
  function stopComicAudio() {
    if (comicAudio) {
      try {
        comicAudio.pause();
        comicAudio.currentTime = 0;
      } catch (_e) {
        // ignore audio teardown errors
      }
      comicAudio = null;
    }
  }
  function clearComicTimer() {
    if (comicTimerId !== null) {
      window.clearTimeout(comicTimerId);
      comicTimerId = null;
    }
    stopComicAudio();
  }

  // 값별 초기 체크 배열 준비
  C.values.forEach(function (v) {
    state.checks[v.id] = v.promises.map(function () {
      return false;
    });
  });

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getValueById(id) {
    return C.values.find(function (v) {
      return v.id === id;
    }) || C.values[0];
  }

  function getEarnedCount() {
    return C.values.filter(function (v) {
      return !!state.earned[v.id];
    }).length;
  }

  function isAllEarned() {
    return getEarnedCount() === C.values.length;
  }

  // 만화/미션이 비어 있으면 해당 단계를 자동으로 건너뜀
  function getStepsForValue(val) {
    const steps = [];
    if (Array.isArray(val.comic) && val.comic.length > 0) {
      steps.push("comic");
    }
    steps.push("explain");
    if (
      val.mission &&
      ((Array.isArray(val.mission.choices) && val.mission.choices.length > 0) ||
        (Array.isArray(val.mission.items) && val.mission.items.length > 0) ||
        (Array.isArray(val.mission.slots) && val.mission.slots.length > 0))
    ) {
      steps.push("mission");
    }
    steps.push("promise");
    return steps;
  }

  function getStepLabel(stepKey) {
    const map = {
      comic: "4컷 만화",
      explain: "설명",
      mission: "상황 미션",
      promise: "약속 체크",
      badge: "배지"
    };
    return map[stepKey] || stepKey;
  }

  function getTodayKorean() {
    const d = new Date();
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  function getPromiseText(item) {
    return typeof item === "string" ? item : item && item.text ? item.text : "";
  }

  function getPromiseSource(item) {
    return item && typeof item === "object" && item.source ? item.source : "";
  }

  // 교표 자리 HTML (그림이 없으면 회색 자리에 이름만)
  function renderEmblem(sizeClass) {
    const hasImg = !!(C.emblem && C.emblem.image);
    const cls = "emblem-slot" + (sizeClass ? " " + sizeClass : "") + (hasImg ? " has-image" : "");
    if (hasImg) {
      return (
        '<div class="' + cls + '">' +
          '<img src="' + escapeHtml(C.emblem.image) + '" alt="' + escapeHtml(C.emblem.label) + '" />' +
        "</div>"
      );
    }
    return '<div class="' + cls + '">' + escapeHtml((C.emblem && C.emblem.label) || "교표") + "</div>";
  }

  // 배지 자리 HTML (얻기 전에는 흑백/회색)
  function renderBadgeChip(val, isEarned, showCheck) {
    const earnedClass = isEarned ? "earned" : "locked";
    const hasImg = !!(val.badge && val.badge.image);
    const style =
      "--badge-color:" + escapeHtml(val.color) +
      ";--badge-bg:" + escapeHtml(val.softBg) +
      ";--badge-ink:" + escapeHtml(val.accent) + ";";

    let inner = "";
    if (hasImg) {
      inner = '<img src="' + escapeHtml(val.badge.image) + '" alt="' + escapeHtml(val.badge.label || val.name) + ' 배지" />';
    } else {
      inner = "<span>" + escapeHtml(val.badge && val.badge.label ? val.badge.label : val.name) + "</span>";
    }

    if (isEarned && showCheck) {
      inner += '<span class="badge-check-mark" aria-hidden="true">✓</span>';
    }

    return (
      '<span class="badge-chip ' + earnedClass + (hasImg ? " has-image" : "") + '" style="' + style + '">' +
        inner +
      "</span>"
    );
  }

  function renderBadgeWithCredit(val, isEarned, showCheck) {
    const showCredit = !!(val.badge && val.badge.image && val.badge.aiGenerated);
    return (
      '<div class="badge-slot-figure">' +
        renderBadgeChip(val, isEarned, showCheck) +
        (showCredit ? '<span class="badge-mini-credit">' + escapeHtml(C.badgeCreditText || C.aiLabelText) + "</span>" : "") +
      "</div>"
    );
  }

  // 상단 5칸 알약 진행 바 HTML
  function renderProgressRack(currentId) {
    const count = getEarnedCount();
    const pills = C.values
      .map(function (v) {
        const earned = !!state.earned[v.id];
        const isCurrent = v.id === currentId;
        const cls =
          "progress-pill " +
          (earned ? "earned" : "locked") +
          (isCurrent ? " current" : "");
        const style = "--pill-bg:" + escapeHtml(v.softBg) + ";";
        return (
          '<button type="button" class="' + cls + '" style="' + style + '" data-action="open-value" data-value-id="' + escapeHtml(v.id) + '" aria-label="' + escapeHtml(v.name) + (earned ? " 완료" : " 시작하기") + '">' +
            (earned ? "✓ " : "") + escapeHtml(v.name) +
          "</button>"
        );
      })
      .join("");

    return (
      '<div class="progress-rack" aria-label="배지 모음 현황">' +
        pills +
        '<span class="progress-count">' + count + " / " + C.values.length + "</span>" +
      "</div>"
    );
  }

  function renderStepTrail(val, currentStep) {
    const steps = getStepsForValue(val).concat(["badge"]);
    return (
      '<div class="step-trail" aria-label="진행 순서">' +
        steps
          .map(function (s, idx) {
            const sep = idx > 0 ? '<span aria-hidden="true">→</span>' : "";
            const cls = s === currentStep ? "is-active" : "";
            return sep + '<span class="' + cls + '">' + escapeHtml(getStepLabel(s)) + "</span>";
          })
          .join("") +
      "</div>"
    );
  }

  function setBackgroundMode(isCrisp) {
    if (isCrisp) {
      appStage.classList.remove("mode-soft");
    } else {
      appStage.classList.add("mode-soft");
    }
  }

  // -------------------------------------------------------------------
  // 화면 1: 시작 화면
  // -------------------------------------------------------------------
  function renderStartScreen() {
    setBackgroundMode(true);

    const previewBadges = C.values
      .map(function (v) {
        const earned = !!state.earned[v.id];
        return (
          '<div class="start-preview-badge" style="left:' + v.pad.x + "%;top:" + v.pad.y + '%;">' +
            renderBadgeChip(v, earned, true) +
          "</div>"
        );
      })
      .join("");

    const aiCredit =
      C.background && C.background.aiGenerated
        ? '<p class="ai-credit start-footer">' + escapeHtml(C.background.creditText) + " · " + escapeHtml(C.badgeCreditText || C.aiLabelText) + "</p>"
        : "<div></div>";

    screenRoot.innerHTML =
      '<div class="screen-enter start-screen">' +
        '<p class="guideline-bar">' + escapeHtml(C.guidelineNotice) + "</p>" +
        '<section class="start-hero">' +
          '<div class="start-school-row">' +
            renderEmblem("") +
            '<span class="start-school-name">' + escapeHtml(C.schoolName) + "</span>" +
          "</div>" +
          '<h1 class="start-title">' + escapeHtml(C.appTitle) + "</h1>" +
          '<p class="start-subtitle">' + escapeHtml(C.appSubtitle) + "</p>" +
        "</section>" +
        '<div class="start-coaster-preview" aria-hidden="true">' + previewBadges + "</div>" +
        '<div class="start-cta-area">' +
          '<div class="start-cta-row">' +
            '<button type="button" class="clay-btn clay-btn-primary" data-action="go-hub">' +
              escapeHtml(C.labels.startButton) +
            "</button>" +
            '<button type="button" class="clay-btn clay-btn-secondary start-sub-btn" data-action="go-comics">' +
              escapeHtml(C.labels.comicArchiveOpenButton || "만화 모아보기") +
            "</button>" +
            '<button type="button" class="clay-btn clay-btn-secondary start-sub-btn" data-action="go-missions">' +
              escapeHtml(C.labels.missionArchiveOpenButton || "미션 모아보기") +
            "</button>" +
            '<button type="button" class="clay-btn clay-btn-secondary start-sticker-btn" data-action="go-stickers">' +
              escapeHtml(C.labels.stickerOpenButton || "스티커 인쇄") +
            "</button>" +
          "</div>" +
        "</div>" +
        aiCredit +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 2: 가치 선택 화면 (그림 속 점토 받침대 5곳 위에 버튼 배치)
  // -------------------------------------------------------------------
  function renderHubScreen() {
    setBackgroundMode(true);
    const count = getEarnedCount();
    const allDone = isAllEarned();

    const coasterButtons = C.values
      .map(function (v) {
        const earned = !!state.earned[v.id];
        return (
          '<button type="button" class="coaster-btn ' + (earned ? "is-earned" : "") + '" ' +
            'style="left:' + v.pad.x + "%;top:" + v.pad.y + '%;" ' +
            'data-action="open-value" data-value-id="' + escapeHtml(v.id) + '" ' +
            'aria-label="' + v.order + "번 " + escapeHtml(v.name) + (earned ? " 배지 받음" : " 시작하기") + '">' +
            renderBadgeChip(v, earned, true) +
            '<span class="coaster-name">' + v.order + ". " + escapeHtml(v.name) + "</span>" +
            '<span class="coaster-state">' + (earned ? "배지 완료" : "약속하기") + "</span>" +
          "</button>"
        );
      })
      .join("");

    const aiCredit =
      C.background && C.background.aiGenerated
        ? '<p class="ai-credit">' + escapeHtml(C.background.creditText) + " · " + escapeHtml(C.badgeCreditText || C.aiLabelText) + "</p>"
        : "";

    screenRoot.innerHTML =
      '<div class="screen-enter hub-screen">' +
        '<header class="hub-topbar">' +
          '<div class="hub-brand">' +
            renderEmblem("sm") +
            '<span class="hub-brand-text">' + escapeHtml(C.schoolName) + " " + escapeHtml(C.appTitle) + "</span>" +
          "</div>" +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-start">' +
            escapeHtml(C.labels.homeButton) +
          "</button>" +
        "</header>" +
        '<section class="hub-title-box">' +
          "<h2>" + escapeHtml(C.labels.hubTitle) + "</h2>" +
          "<p>" + (allDone ? "배지 5개를 모두 모았어요! 다짐서를 만들어 볼까요?" : escapeHtml(C.labels.hubHint) + " (모은 배지 " + count + " / " + C.values.length + ")") + "</p>" +
        "</section>" +
        '<div class="coaster-map" aria-label="5가지 핵심 가치 선택">' + coasterButtons + "</div>" +
        '<div class="hub-bottom">' +
          '<button type="button" class="clay-btn clay-btn-primary" data-action="go-certificate" ' + (allDone ? "" : "disabled") + ">" +
            (allDone
              ? escapeHtml(C.labels.goCertificateButton)
              : escapeHtml(C.labels.certificateLockedText) + " (" + count + "/5)") +
          "</button>" +
          aiCredit +
        "</div>" +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 3-A: 4컷 만화 (한 번에 1컷씩, 6초 자동 진행, 건너뛰기 불가)
  // -------------------------------------------------------------------
  function renderComicScreen(val) {
    setBackgroundMode(false);
    clearComicTimer();

    const panels = val.comic || [];
    if (panels.length === 0) {
      state.view = "explain";
      renderExplainScreen(val);
      return;
    }

    const idx = Math.max(0, Math.min(state.comicIndex, panels.length - 1));
    const current = panels[idx];
    const sideClass = current.bubbleSide === "right" ? "side-right" : "side-left";

    // 다음 컷 이미지 미리 불러오기 (넘어갈 때 깜빡임 방지)
    if (idx === 0) {
      panels.forEach(function (p) {
        if (p && p.image) {
          const pre = new Image();
          pre.src = p.image;
        }
      });
    }

    const segsHtml = panels
      .map(function (_, sIdx) {
        let cls = "comic-seg";
        if (sIdx < idx) cls += " is-done";
        else if (sIdx === idx) cls += " is-active";
        return '<div class="' + cls + '"><span class="comic-seg-fill"></span></div>';
      })
      .join("");

    const bubbleHtml =
      current.line
        ? '<div class="comic-bubble-lane ' + sideClass + '">' +
            '<div class="comic-bubble">' +
              (current.speaker ? '<span class="comic-speaker">' + escapeHtml(current.speaker) + "</span>" : "") +
              '<span class="comic-line">' + escapeHtml(current.line) + "</span>" +
            "</div>" +
          "</div>"
        : "";

    const isArchiveMode = state.comicReturnView === "comics";
    const backAction = isArchiveMode ? "go-comics" : "go-hub";
    const backLabel = isArchiveMode
      ? (C.labels.comicArchiveBackButton || "모아보기로")
      : C.labels.hubButton;

    const hasAiAudio = !!(current.audio && current.audioAiGenerated);
    const creditLine = hasAiAudio
      ? (C.comicWithVoiceCreditText || "그림·목소리: 생성형 AI로 제작")
      : (C.comicCreditText || C.aiLabelText);
    const aiTag = current.aiGenerated || hasAiAudio
      ? '<p class="ai-credit">' + escapeHtml(creditLine) + "</p>"
      : "";

    screenRoot.innerHTML =
      '<div class="screen-enter lesson-screen">' +
        '<header class="lesson-topbar">' +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="' + backAction + '">← ' + escapeHtml(backLabel) + "</button>" +
        "</header>" +
        '<section class="lesson-card comic-card-tight" style="--value-soft:' + escapeHtml(val.softBg) + ";--value-color:" + escapeHtml(val.color) + ";--value-accent:" + escapeHtml(val.accent) + ';">' +
          '<div class="comic-stage">' +
            '<div class="comic-progress-bar" aria-label="만화 진행 바">' + segsHtml + "</div>" +
            '<div class="comic-frame-wrap">' +
              bubbleHtml +
              '<div class="comic-img-box">' +
                '<img src="' + escapeHtml(current.image) + '" alt="' + escapeHtml(val.name) + ' 만화" />' +
              "</div>" +
              aiTag +
            "</div>" +
          "</div>" +
        "</section>" +
      "</div>";

    // 현재 컷 대사 음성 재생 (자동재생 제한 시 오류 없이 무시)
    if (current.audio) {
      try {
        const audio = new Audio(current.audio);
        comicAudio = audio;
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {});
        }
      } catch (_err) {
        // ignore audio playback errors
      }
    }

    // 6초 뒤 자동으로 다음 컷(4번째 컷 끝나면 설명 또는 만화 모아보기 화면)으로 전환
    comicTimerId = window.setTimeout(function () {
      comicTimerId = null;
      if (state.view !== "comic" || state.activeValueId !== val.id) return;
      if (idx < panels.length - 1) {
        state.comicIndex = idx + 1;
        renderComicScreen(val);
      } else {
        stopComicAudio();
        state.comicIndex = 0;
        if (state.comicReturnView === "comics") {
          state.comicReturnView = null;
          state.view = "comics";
        } else {
          state.view = "explain";
        }
        render();
      }
    }, 6000);
  }

  // -------------------------------------------------------------------
  // 화면 3-A2: 만화 모아보기 (5편 자유 감상 · 학생 진행/배지에 영향 없음)
  // -------------------------------------------------------------------
  function renderComicArchiveScreen() {
    setBackgroundMode(false);
    const comicValues = C.values.filter(function (v) {
      return Array.isArray(v.comic) && v.comic.length > 0;
    });

    const cardsHtml = comicValues
      .map(function (v) {
        const thumb = v.comic[0].image;
        return (
          '<button type="button" class="comic-archive-card" ' +
            'style="--value-soft:' + escapeHtml(v.softBg) + ";--value-color:" + escapeHtml(v.color) + ";--value-accent:" + escapeHtml(v.accent) + ';" ' +
            'data-action="watch-comic" data-value-id="' + escapeHtml(v.id) + '" ' +
            'aria-label="' + escapeHtml(v.name) + ' 만화 바로 보기">' +
            '<div class="comic-archive-thumb">' +
              '<img src="' + escapeHtml(thumb) + '" alt="' + escapeHtml(v.name) + ' 만화 미리보기" />' +
            "</div>" +
            '<div class="comic-archive-meta">' +
              '<span class="comic-archive-name-wrap">' +
                '<span class="comic-archive-dot" aria-hidden="true"></span>' +
                '<span class="comic-archive-name">' + escapeHtml(v.name) + "</span>" +
              "</span>" +
              '<span class="comic-archive-cta">' + escapeHtml(C.labels.comicArchiveWatchButton || "바로 보기") + "</span>" +
            "</div>" +
          "</button>"
        );
      })
      .join("");

    screenRoot.innerHTML =
      '<div class="screen-enter comics-screen">' +
        '<header class="comics-topbar">' +
          '<div class="comics-topbar-left">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-start">← ' + escapeHtml(C.labels.homeButton) + "</button>" +
            '<h2 class="comics-title">' + escapeHtml(C.labels.comicArchiveTitle || "만화 모아보기") + "</h2>" +
          "</div>" +
          '<p class="comics-hint">' + escapeHtml(C.labels.comicArchiveHint || "보고 싶은 약속 만화를 골라 바로 감상해요.") + "</p>" +
        "</header>" +
        '<div class="comics-grid">' + cardsHtml + "</div>" +
        '<p class="ai-credit comics-footer-credit">' + escapeHtml(C.comicWithVoiceCreditText || C.comicCreditText || C.aiLabelText) + "</p>" +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 3-A3: 미션 모아보기 (5개 자유 체험 · 학생 진행/배지에 영향 없음)
  // -------------------------------------------------------------------
  function renderMissionArchiveScreen() {
    setBackgroundMode(false);
    const missionValues = C.values.filter(function (v) {
      return !!v.mission;
    });

    const cardsHtml = missionValues
      .map(function (v) {
        const m = v.mission;
        const emoji = m.cardEmoji || "📒";
        return (
          '<button type="button" class="comic-archive-card" ' +
            'style="--value-soft:' + escapeHtml(v.softBg) + ";--value-color:" + escapeHtml(v.color) + ";--value-accent:" + escapeHtml(v.accent) + ';" ' +
            'data-action="play-mission" data-value-id="' + escapeHtml(v.id) + '" ' +
            'aria-label="' + escapeHtml(v.name) + ' 미션 해 보기">' +
            '<div class="mission-archive-preview">' +
              '<span class="mission-archive-emoji" aria-hidden="true">' + escapeHtml(emoji) + "</span>" +
              '<span class="mission-archive-title">' + escapeHtml(m.title) + "</span>" +
            "</div>" +
            '<div class="comic-archive-meta">' +
              '<span class="comic-archive-name-wrap">' +
                '<span class="comic-archive-dot" aria-hidden="true"></span>' +
                '<span class="comic-archive-name">' + escapeHtml(v.name) + "</span>" +
              "</span>" +
              '<span class="comic-archive-cta">' + escapeHtml(C.labels.missionArchivePlayButton || "해 보기") + "</span>" +
            "</div>" +
          "</button>"
        );
      })
      .join("");

    screenRoot.innerHTML =
      '<div class="screen-enter comics-screen">' +
        '<header class="comics-topbar">' +
          '<div class="comics-topbar-left">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-start">← ' + escapeHtml(C.labels.homeButton) + "</button>" +
            '<h2 class="comics-title">' + escapeHtml(C.labels.missionArchiveTitle || "미션 모아보기") + "</h2>" +
          "</div>" +
          '<p class="comics-hint">' + escapeHtml(C.labels.missionArchiveHint || "해보고 싶은 상황 미션을 골라 바로 도전해요.") + "</p>" +
        "</header>" +
        '<div class="comics-grid">' + cardsHtml + "</div>" +
      "</div>";
  }

  let activeDragGhost = null;
  function removeDragGhost() {
    if (activeDragGhost && activeDragGhost.parentNode) {
      activeDragGhost.parentNode.removeChild(activeDragGhost);
    }
    activeDragGhost = null;
  }

  function attemptPlaceSource(val, chipId, slotId) {
    const m = val.mission;
    if (!m || m.type !== "drag-sources") return;
    const store = getMissionStore();
    const prev = store[val.id] || {
      placements: {},
      selectedChipId: "",
      wrongChipId: "",
      wrongSlotId: "",
      solved: false
    };
    if (prev.solved) return;

    const placements = Object.assign({}, prev.placements || {});
    if (placements[slotId]) return;

    const chipItem = m.items.find(function (it) { return it.id === chipId; });
    if (!chipItem) return;

    const requiredCount = m.requiredCount || m.slots.length;
    if (chipItem.targetSlot === slotId) {
      placements[slotId] = chipId;
      const doneCount = Object.keys(placements).length;
      store[val.id] = {
        placements: placements,
        selectedChipId: "",
        wrongChipId: "",
        wrongSlotId: "",
        solved: doneCount >= requiredCount
      };
    } else {
      store[val.id] = {
        placements: placements,
        selectedChipId: "",
        wrongChipId: chipId,
        wrongSlotId: slotId,
        solved: false
      };
    }
    render();
  }

  function bindDragSourcesEvents(val) {
    removeDragGhost();
    const chips = screenRoot.querySelectorAll("[data-drag-chip]");
    const slots = screenRoot.querySelectorAll("[data-drop-slot]");
    if (!chips.length || !slots.length) return;

    function findSlotAtPoint(clientX, clientY) {
      for (let i = 0; i < slots.length; i++) {
        const rect = slots[i].getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return slots[i];
        }
      }
      return null;
    }

    function clearHoverSlots() {
      slots.forEach(function (s) {
        s.classList.remove("is-hover-over");
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener("pointerdown", function (evt) {
        if (chip.disabled) return;
        const chipId = chip.getAttribute("data-drag-chip");
        const startX = evt.clientX;
        const startY = evt.clientY;
        let dragging = false;
        let hoverSlot = null;

        try {
          chip.setPointerCapture(evt.pointerId);
        } catch (_e) {
          // ignore if capture unavailable
        }

        function onMove(moveEvt) {
          const dx = moveEvt.clientX - startX;
          const dy = moveEvt.clientY - startY;
          if (!dragging && Math.hypot(dx, dy) > 8) {
            dragging = true;
            chip.classList.add("is-dragging");
            const ghost = document.createElement("div");
            ghost.className = "drag-floating-ghost";
            ghost.textContent = chip.textContent;
            document.body.appendChild(ghost);
            activeDragGhost = ghost;
          }
          if (dragging && activeDragGhost) {
            activeDragGhost.style.left = moveEvt.clientX + "px";
            activeDragGhost.style.top = moveEvt.clientY + "px";
            const target = findSlotAtPoint(moveEvt.clientX, moveEvt.clientY);
            if (target !== hoverSlot) {
              clearHoverSlots();
              hoverSlot = target;
              if (hoverSlot && !hoverSlot.classList.contains("is-filled")) {
                hoverSlot.classList.add("is-hover-over");
              }
            }
          }
        }

        function onEnd(endEvt) {
          chip.removeEventListener("pointermove", onMove);
          chip.removeEventListener("pointerup", onEnd);
          chip.removeEventListener("pointercancel", onEnd);
          chip.classList.remove("is-dragging");
          clearHoverSlots();
          removeDragGhost();

          if (dragging) {
            const targetSlot = findSlotAtPoint(endEvt.clientX, endEvt.clientY);
            if (targetSlot) {
              const slotId = targetSlot.getAttribute("data-drop-slot");
              attemptPlaceSource(val, chipId, slotId);
            }
          } else {
            // 탭-후-탭 보조 조작 (끌기가 서툰 학생 배려)
            const store = getMissionStore();
            const prev = store[val.id] || {
              placements: {},
              selectedChipId: "",
              wrongChipId: "",
              wrongSlotId: "",
              solved: false
            };
            if (!prev.solved) {
              store[val.id] = {
                placements: prev.placements || {},
                selectedChipId: prev.selectedChipId === chipId ? "" : chipId,
                wrongChipId: "",
                wrongSlotId: "",
                solved: false
              };
              render();
            }
          }
        }

        chip.addEventListener("pointermove", onMove);
        chip.addEventListener("pointerup", onEnd);
        chip.addEventListener("pointercancel", onEnd);
      });
    });
  }

  // -------------------------------------------------------------------
  // 화면 3-B: 핵심 가치 설명
  // -------------------------------------------------------------------
  function renderExplainScreen(val) {
    setBackgroundMode(false);
    const steps = getStepsForValue(val);
    const hasComic = steps.indexOf("comic") !== -1;
    const hasMission = steps.indexOf("mission") !== -1;

    const mediaHtml = val.explanationImage
      ? '<figure class="media-figure">' +
          '<img src="' + escapeHtml(val.explanationImage) + '" alt="' + escapeHtml(val.name) + ' 설명 그림" />' +
          (val.explanationAiGenerated ? '<figcaption class="ai-credit">' + escapeHtml(C.aiLabelText) + "</figcaption>" : "") +
        "</figure>"
      : "";

    screenRoot.innerHTML =
      '<div class="screen-enter lesson-screen">' +
        '<header class="lesson-topbar">' +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-hub">← ' + escapeHtml(C.labels.hubButton) + "</button>" +
          renderProgressRack(val.id) +
        "</header>" +
        '<section class="lesson-card" style="--value-soft:' + escapeHtml(val.softBg) + ";--value-color:" + escapeHtml(val.color) + ";--value-accent:" + escapeHtml(val.accent) + ';">' +
          '<div class="lesson-header">' +
            '<div class="lesson-value-head">' +
              renderBadgeWithCredit(val, !!state.earned[val.id], true) +
              "<div>" +
                '<div class="lesson-kicker">' + val.order + "번째 핵심 가치</div>" +
                '<h2 class="lesson-title">' + escapeHtml(val.name) + "</h2>" +
              "</div>" +
            "</div>" +
            renderStepTrail(val, "explain") +
          "</div>" +
          '<div class="lesson-body">' +
            mediaHtml +
            '<div class="explain-box">' + escapeHtml(val.explanation) + "</div>" +
          "</div>" +
          '<footer class="lesson-footer">' +
            (hasComic
              ? '<button type="button" class="clay-btn clay-btn-secondary" data-action="prev-step">← 만화 보기</button>'
              : '<span class="lesson-footer-status">설명을 읽어 보고 다음으로 넘어가세요</span>') +
            '<button type="button" class="clay-btn clay-btn-primary" data-action="next-step">' +
              escapeHtml(hasMission ? C.labels.nextToMission : C.labels.nextToPromise) + " →" +
            "</button>" +
          "</footer>" +
        "</section>" +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 3-C: 상황 미션 (mission 객체가 채워졌을 때만 표시)
  // -------------------------------------------------------------------
  function getMissionStore() {
    return state.missionReturnView === "missions"
      ? state.missionArchiveState
      : state.missionState;
  }

  function renderMissionShell(val, m, counterText, isSolved, bodyHtml, resultBarClass, resultTextHtml) {
    const isArchiveMode = state.missionReturnView === "missions";
    const topBackAction = isArchiveMode ? "go-missions" : "go-hub";
    const topBackLabel = isArchiveMode
      ? (C.labels.missionArchiveBackButton || "모아보기로")
      : C.labels.hubButton;

    const rightActionHtml = isSolved
      ? (isArchiveMode
          ? '<button type="button" class="clay-btn clay-btn-primary mission-next-btn" data-action="go-missions">' + escapeHtml(C.labels.missionArchiveBackButton || "모아보기로") + " →</button>"
          : '<button type="button" class="clay-btn clay-btn-primary mission-next-btn" data-action="next-step">' + escapeHtml(m.nextButtonLabel || "약속 보러 가기") + " →</button>")
      : (isArchiveMode
          ? '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-missions">← ' + escapeHtml(C.labels.missionArchiveBackButton || "모아보기로") + "</button>"
          : '<button type="button" class="clay-btn clay-btn-secondary" data-action="prev-step">← 이전</button>');

    const topRightHtml = isArchiveMode ? "" : renderProgressRack(val.id);
    const trailHtml = isArchiveMode ? "" : renderStepTrail(val, "mission");
    const appBarCounter = counterText
      ? '<span class="tablet-app-counter' + (isSolved ? " is-done" : "") + '">' + escapeHtml(counterText) + "</span>"
      : "";

    screenRoot.innerHTML =
      '<div class="screen-enter lesson-screen">' +
        '<header class="lesson-topbar">' +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="' + topBackAction + '">← ' + escapeHtml(topBackLabel) + "</button>" +
          topRightHtml +
        "</header>" +
        '<section class="lesson-card mission-card-tight" style="--value-soft:' + escapeHtml(val.softBg) + ";--value-color:" + escapeHtml(val.color) + ";--value-accent:" + escapeHtml(val.accent) + ';">' +
          '<div class="mission-header-row">' +
            '<div class="mission-title-group">' +
              '<span class="mission-tag">' + escapeHtml(m.tag || "미션") + "</span>" +
              '<h2 class="mission-main-title">' + escapeHtml(m.title) + "</h2>" +
            "</div>" +
            trailHtml +
          "</div>" +
          '<div class="mission-copy-block">' +
            '<p class="mission-situation">' + escapeHtml(m.situation) + "</p>" +
            '<p class="mission-instruction">' + escapeHtml(m.instruction) + "</p>" +
          "</div>" +
          '<div class="mission-tablet-frame" aria-label="' + escapeHtml(m.deviceTitle || "디벗 화면") + '">' +
            '<div class="mission-tablet-bezel" aria-hidden="true"><span class="tablet-cam-dot"></span></div>' +
            '<div class="mission-tablet-screen">' +
              '<div class="tablet-app-bar">' +
                '<span class="tablet-app-title">' + escapeHtml(m.deviceTitle || "디벗 화면") + "</span>" +
                appBarCounter +
              "</div>" +
              bodyHtml +
            "</div>" +
          "</div>" +
          '<div class="' + resultBarClass + '" role="status" aria-live="polite">' +
            '<div class="mission-result-text">' + resultTextHtml + "</div>" +
            rightActionHtml +
          "</div>" +
        "</section>" +
      "</div>";
  }

  function renderMissionScreen(val) {
    setBackgroundMode(false);
    const m = val.mission;
    const store = getMissionStore();

    // 1) 주도성: 디벗 배움 기록장 카드 고르기
    if (m.type === "select-cards" && Array.isArray(m.items)) {
      const ms = store[val.id] || { foundIndexes: [], wrongIndex: -1, solved: false };
      const foundList = Array.isArray(ms.foundIndexes) ? ms.foundIndexes : [];
      const requiredCount = m.requiredCount || m.items.filter(function (it) { return !!it.isCorrect; }).length;
      const foundCount = foundList.length;
      const remain = Math.max(0, requiredCount - foundCount);

      const cardsHtml = m.items
        .map(function (it, idx) {
          const isFound = foundList.indexOf(idx) !== -1;
          const isWrong = !ms.solved && ms.wrongIndex === idx;
          let cls = "mission-record-card";
          if (isFound) cls += " is-correct";
          else if (isWrong) cls += " is-wrong";
          else if (ms.solved) cls += " is-dimmed";

          const disabledAttr = ms.solved || isFound ? " disabled" : "";
          const checkBadge = isFound ? '<span class="record-check-badge" aria-hidden="true">✓</span>' : "";
          return (
            '<button type="button" class="' + cls + '" data-action="pick-mission-card" data-card-index="' + idx + '" aria-pressed="' + (isFound ? "true" : "false") + '"' + disabledAttr + ">" +
              checkBadge +
              '<span class="record-emoji" aria-hidden="true">' + escapeHtml(it.emoji) + "</span>" +
              '<span class="record-text">' + escapeHtml(it.text) + "</span>" +
            "</button>"
          );
        })
        .join("");

      let barCls = "mission-result-bar";
      let textHtml = "";
      if (ms.solved) {
        barCls += " is-complete";
        textHtml =
          '<span class="mission-complete-badge">' + escapeHtml(m.completeTitle || "미션 완료!") + "</span>" +
          '<span class="mission-learned-text">' + escapeHtml(m.learned || "") + "</span>";
      } else if (ms.wrongIndex >= 0) {
        barCls += " is-hint";
        textHtml = '<span class="mission-result-status">' + escapeHtml(m.hint || "다시 한 번 살펴보세요.") + "</span>";
      } else if (foundCount > 0) {
        textHtml = '<span class="mission-result-status">잘 찾았어요! ' + remain + "장 더 골라 눌러요.</span>";
      } else {
        textHtml = '<span class="mission-result-status">카드를 눌러 스스로 성장한 기록 ' + requiredCount + "장을 찾아보세요.</span>";
      }

      renderMissionShell(
        val,
        m,
        "찾은 기록 " + foundCount + " / " + requiredCount,
        !!ms.solved,
        '<div class="mission-record-grid">' + cardsHtml + "</div>",
        barCls,
        textHtml
      );
      return;
    }

    // 2) 합목적성: 공부와 상관없는 알림 ✕ 눌러 닫기
    if (m.type === "dismiss-notifications" && Array.isArray(m.items)) {
      const ms = store[val.id] || { closedIndexes: [], wrongIndex: -1, solved: false };
      const closedList = Array.isArray(ms.closedIndexes) ? ms.closedIndexes : [];
      const requiredCount = m.requiredCount || m.items.filter(function (it) { return !!it.shouldClose; }).length;
      const closedCount = closedList.length;
      const remain = Math.max(0, requiredCount - closedCount);

      const rowsHtml = m.items
        .map(function (it, idx) {
          const isClosed = closedList.indexOf(idx) !== -1;
          const isWrong = !ms.solved && ms.wrongIndex === idx;
          let cls = "notif-row";
          if (isClosed) cls += " is-closed";
          else if (isWrong) cls += " is-wrong";

          const rightCtrl = isClosed
            ? '<span class="notif-closed-badge">닫힘 ✓</span>'
            : '<button type="button" class="notif-close-btn" data-action="close-notif" data-notif-index="' + idx + '" aria-label="알림 닫기"' + (ms.solved ? " disabled" : "") + ">✕</button>";

          return (
            '<div class="' + cls + '">' +
              '<div class="notif-row-main">' +
                '<span class="notif-emoji" aria-hidden="true">' + escapeHtml(it.emoji) + "</span>" +
                '<span class="notif-text">' + escapeHtml(it.text) + "</span>" +
              "</div>" +
              rightCtrl +
            "</div>"
          );
        })
        .join("");

      let barCls = "mission-result-bar";
      let textHtml = "";
      if (ms.solved) {
        barCls += " is-complete";
        textHtml =
          '<span class="mission-complete-badge">' + escapeHtml(m.completeTitle || "미션 완료!") + "</span>" +
          '<span class="mission-learned-text">' + escapeHtml(m.learned || "") + "</span>";
      } else if (ms.wrongIndex >= 0) {
        barCls += " is-hint";
        textHtml = '<span class="mission-result-status">' + escapeHtml(m.hint || "다시 살펴보세요.") + "</span>";
      } else if (closedCount > 0) {
        textHtml = '<span class="mission-result-status">잘 닫았어요! ' + remain + "개 더 닫아 보세요.</span>";
      } else {
        textHtml = '<span class="mission-result-status">공부와 상관없는 알림의 ✕ 버튼을 눌러 ' + requiredCount + "개를 닫아요.</span>";
      }

      renderMissionShell(
        val,
        m,
        "닫은 알림 " + closedCount + " / " + requiredCount,
        !!ms.solved,
        '<div class="notif-list">' + rowsHtml + "</div>",
        barCls,
        textHtml
      );
      return;
    }

    // 3) 포용성: 모둠 채팅방 속상한 말풍선 고쳐 쓰기
    if (m.type === "rewrite-chat" && Array.isArray(m.items)) {
      const ms = store[val.id] || { pickedIndex: -1, wrongIndex: -1, solved: false };
      const chosenItem = ms.solved && ms.pickedIndex >= 0 ? m.items[ms.pickedIndex] : null;

      const optionsHtml = m.items
        .map(function (it, idx) {
          const isCorrectPicked = ms.solved && ms.pickedIndex === idx;
          const isWrong = !ms.solved && ms.wrongIndex === idx;
          let cls = "chat-option-btn";
          if (isCorrectPicked) cls += " is-correct";
          else if (isWrong) cls += " is-wrong";
          else if (ms.solved) cls += " is-dimmed";

          return (
            '<button type="button" class="' + cls + '" data-action="pick-chat-reply" data-reply-index="' + idx + '"' + (ms.solved ? " disabled" : "") + ">" +
              '<span class="chat-option-emoji" aria-hidden="true">' + escapeHtml(it.emoji) + "</span>" +
              '<span class="chat-option-text">' + escapeHtml(it.text) + "</span>" +
            "</button>"
          );
        })
        .join("");

      const draftRowHtml = chosenItem
        ? '<div class="chat-bubble-row is-me"><div class="chat-msg sent">' + escapeHtml(chosenItem.emoji + " " + chosenItem.text) + "</div></div>"
        : '<div class="chat-bubble-row is-me"><div class="chat-msg draft"><span class="chat-draft-label">보내기 전:</span>“' + escapeHtml(m.originalDraft) + "”</div></div>";

      const chatBodyHtml =
        '<div class="chat-sim-wrap">' +
          '<div class="chat-log">' +
            '<div class="chat-bubble-row is-friend"><div class="chat-msg friend">' + escapeHtml(m.friendNotice) + "</div></div>" +
            draftRowHtml +
          "</div>" +
          '<div class="chat-options-grid">' + optionsHtml + "</div>" +
        "</div>";

      let barCls = "mission-result-bar";
      let textHtml = "";
      if (ms.solved) {
        barCls += " is-complete";
        textHtml =
          '<span class="mission-complete-badge">' + escapeHtml(m.completeTitle || "미션 완료!") + "</span>" +
          '<span class="mission-learned-text">' + escapeHtml(m.learned || "") + "</span>";
      } else if (ms.wrongIndex >= 0) {
        barCls += " is-hint";
        textHtml = '<span class="mission-result-status">' + escapeHtml(m.hint || "다시 골라 보세요.") + "</span>";
      } else {
        textHtml = '<span class="mission-result-status">친구를 존중하며 함께하는 말풍선 1개를 눌러 바꿔 보내요.</span>';
      }

      renderMissionShell(
        val,
        m,
        ms.solved ? "고쳐 보내기 완료" : "고쳐 보내기 전",
        !!ms.solved,
        chatBodyHtml,
        barCls,
        textHtml
      );
      return;
    }

    // 4) 안전성: 사진 속 개인정보 찾아 눌러 가림 스티커 붙이기
    if (m.type === "mask-privacy" && Array.isArray(m.items)) {
      const ms = store[val.id] || { maskedIndexes: [], wrongIndex: -1, solved: false };
      const maskedList = Array.isArray(ms.maskedIndexes) ? ms.maskedIndexes : [];
      const requiredCount = m.requiredCount || m.items.filter(function (it) { return !!it.shouldMask; }).length;
      const maskedCount = maskedList.length;
      const remain = Math.max(0, requiredCount - maskedCount);

      const spotsHtml = m.items
        .map(function (it, idx) {
          const isMasked = maskedList.indexOf(idx) !== -1;
          const isWrong = !ms.solved && ms.wrongIndex === idx;
          let cls = "photo-spot-btn";
          if (isMasked) cls += " is-masked";
          else if (isWrong) cls += " is-wrong";
          else if (ms.solved) cls += " is-dimmed";

          const sticker = isMasked ? '<span class="photo-sticker-overlay">🙈 가림 완료</span>' : "";
          return (
            '<button type="button" class="' + cls + '" data-action="mask-photo-spot" data-spot-index="' + idx + '"' + (ms.solved || isMasked ? " disabled" : "") + ">" +
              '<span class="record-emoji" aria-hidden="true">' + escapeHtml(it.emoji) + "</span>" +
              '<span class="record-text">' + escapeHtml(it.text) + "</span>" +
              sticker +
            "</button>"
          );
        })
        .join("");

      let barCls = "mission-result-bar";
      let textHtml = "";
      if (ms.solved) {
        barCls += " is-complete";
        textHtml =
          '<span class="mission-complete-badge">' + escapeHtml(m.completeTitle || "미션 완료!") + "</span>" +
          '<span class="mission-learned-text">' + escapeHtml(m.learned || "") + "</span>";
      } else if (ms.wrongIndex >= 0) {
        barCls += " is-hint";
        textHtml = '<span class="mission-result-status">' + escapeHtml(m.hint || "다시 살펴보세요.") + "</span>";
      } else if (maskedCount > 0) {
        textHtml = '<span class="mission-result-status">잘 가렸어요! 개인정보 ' + remain + "곳을 더 찾아 눌러요.</span>";
      } else {
        textHtml = '<span class="mission-result-status">사진 속 개인정보 ' + requiredCount + "곳을 눌러 가림 스티커를 붙여요.</span>";
      }

      renderMissionShell(
        val,
        m,
        "가린 정보 " + maskedCount + " / " + requiredCount,
        !!ms.solved,
        '<div class="photo-stage">' + spotsHtml + "</div>",
        barCls,
        textHtml
      );
      return;
    }

    // 5) 투명성: 발표 자료 슬라이드에 출처 딱지 끌어다 놓기 (손가락·마우스 모두 지원)
    if (m.type === "drag-sources" && Array.isArray(m.slots) && Array.isArray(m.items)) {
      const ms = store[val.id] || {
        placements: {},
        selectedChipId: "",
        wrongChipId: "",
        wrongSlotId: "",
        solved: false
      };
      const placements = ms.placements || {};
      const placedChipIds = Object.keys(placements).map(function (k) { return placements[k]; });
      const requiredCount = m.requiredCount || m.slots.length;
      const placedCount = Object.keys(placements).length;
      const remain = Math.max(0, requiredCount - placedCount);

      const slotsHtml = m.slots
        .map(function (slot) {
          const filledId = placements[slot.id] || "";
          const filledItem = filledId
            ? m.items.find(function (it) { return it.id === filledId; })
            : null;
          let cls = "slide-slot-card";
          if (filledItem) cls += " is-filled";
          else if (ms.wrongSlotId === slot.id) cls += " is-wrong";
          else if (ms.selectedChipId) cls += " is-drop-ready";

          const targetHtml = filledItem
            ? escapeHtml(filledItem.emoji + " " + filledItem.text) + " ✓"
            : (ms.selectedChipId ? "여기에 놓기" : "출처 딱지 자리");

          return (
            '<div class="' + cls + '" data-drop-slot="' + escapeHtml(slot.id) + '" data-action="drop-on-slot" data-slot-id="' + escapeHtml(slot.id) + '">' +
              '<span class="slide-slot-emoji" aria-hidden="true">' + escapeHtml(slot.emoji) + "</span>" +
              '<span class="slide-slot-label">' + escapeHtml(slot.label) + "</span>" +
              '<div class="slide-slot-target">' + targetHtml + "</div>" +
            "</div>"
          );
        })
        .join("");

      const trayItems = m.items.filter(function (it) {
        return placedChipIds.indexOf(it.id) === -1;
      });
      const chipsHtml = trayItems
        .map(function (it) {
          let cls = "source-chip";
          if (ms.selectedChipId === it.id) cls += " is-selected";
          if (ms.wrongChipId === it.id) cls += " is-wrong";
          return (
            '<button type="button" class="' + cls + '" data-drag-chip="' + escapeHtml(it.id) + '"' + (ms.solved ? " disabled" : "") + ">" +
              '<span aria-hidden="true">' + escapeHtml(it.emoji) + "</span>" +
              "<span>" + escapeHtml(it.text) + "</span>" +
            "</button>"
          );
        })
        .join("");

      const bodyHtml =
        '<div class="drag-mission-wrap">' +
          '<div class="slide-slots-grid">' + slotsHtml + "</div>" +
          '<div class="source-tray" aria-label="출처 딱지 모음">' + chipsHtml + "</div>" +
        "</div>";

      let barCls = "mission-result-bar";
      let textHtml = "";
      if (ms.solved) {
        barCls += " is-complete";
        textHtml =
          '<span class="mission-complete-badge">' + escapeHtml(m.completeTitle || "미션 완료!") + "</span>" +
          '<span class="mission-learned-text">' + escapeHtml(m.learned || "") + "</span>";
      } else if (ms.wrongChipId || ms.wrongSlotId) {
        barCls += " is-hint";
        textHtml = '<span class="mission-result-status">' + escapeHtml(m.hint || "다시 맞춰 보세요.") + "</span>";
      } else if (placedCount > 0) {
        textHtml = '<span class="mission-result-status">좋아요! 알맞은 출처 딱지 ' + remain + "개를 더 붙여 보세요.</span>";
      } else {
        textHtml = '<span class="mission-result-status">출처 딱지를 끌어 알맞은 자료 칸에 놓아 보세요. (누른 뒤 칸을 눌러도 돼요!)</span>';
      }

      renderMissionShell(
        val,
        m,
        "붙인 출처 " + placedCount + " / " + requiredCount,
        !!ms.solved,
        bodyHtml,
        barCls,
        textHtml
      );
      bindDragSourcesEvents(val);
      return;
    }

    const ms = store[val.id] || { selectedIndex: -1, solved: false };

    const mediaHtml = m.image
      ? '<figure class="media-figure">' +
          '<img src="' + escapeHtml(m.image) + '" alt="' + escapeHtml(val.name) + ' 상황 미션 그림" />' +
          (m.aiGenerated ? '<figcaption class="ai-credit">' + escapeHtml(C.aiLabelText) + "</figcaption>" : "") +
        "</figure>"
      : "";

    const choicesHtml = m.choices.map(function (ch, idx) {
      let cls = "mission-choice-btn";
      if (ms.selectedIndex === idx) {
        cls += ch.isCorrect ? " is-correct" : " is-wrong";
      }
      return (
        '<button type="button" class="' + cls + '" data-action="pick-mission" data-choice-index="' + idx + '">' +
          escapeHtml(ch.text) +
        "</button>"
      );
    }).join("");

    const feedbackText =
      ms.selectedIndex >= 0 && m.choices[ms.selectedIndex]
        ? m.choices[ms.selectedIndex].feedback || ""
        : "";

    screenRoot.innerHTML =
      '<div class="screen-enter lesson-screen">' +
        '<header class="lesson-topbar">' +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-hub">← ' + escapeHtml(C.labels.hubButton) + "</button>" +
          renderProgressRack(val.id) +
        "</header>" +
        '<section class="lesson-card" style="--value-soft:' + escapeHtml(val.softBg) + ";--value-color:" + escapeHtml(val.color) + ";--value-accent:" + escapeHtml(val.accent) + ';">' +
          '<div class="lesson-header">' +
            '<div class="lesson-value-head">' +
              renderBadgeWithCredit(val, !!state.earned[val.id], true) +
              "<div>" +
                '<div class="lesson-kicker">' + val.order + "번째 핵심 가치</div>" +
                '<h2 class="lesson-title">' + escapeHtml(val.name) + "</h2>" +
              "</div>" +
            "</div>" +
            renderStepTrail(val, "mission") +
          "</div>" +
          '<div class="lesson-body">' +
            mediaHtml +
            '<p class="mission-prompt">' + escapeHtml(m.prompt) + "</p>" +
            '<div class="mission-choices">' + choicesHtml + "</div>" +
            '<p class="mission-feedback">' + escapeHtml(feedbackText) + "</p>" +
          "</div>" +
          '<footer class="lesson-footer">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="prev-step">← 이전</button>' +
            '<button type="button" class="clay-btn clay-btn-primary" data-action="next-step" ' + (ms.solved ? "" : "disabled") + ">" +
              escapeHtml(C.labels.nextToPromise) + " →" +
            "</button>" +
          "</footer>" +
        "</section>" +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 3-D: 약속 체크 (가치마다 3개)
  // -------------------------------------------------------------------
  function renderPromiseScreen(val) {
    setBackgroundMode(false);
    const list = state.checks[val.id] || [];
    const checkedCount = list.filter(Boolean).length;
    const allChecked = checkedCount === val.promises.length;

    const itemsHtml = val.promises
      .map(function (item, idx) {
        const checked = !!list[idx];
        const text = getPromiseText(item);
        const src = getPromiseSource(item);
        return (
          '<button type="button" role="checkbox" aria-checked="' + (checked ? "true" : "false") + '" ' +
            'class="promise-item ' + (checked ? "is-checked" : "") + '" ' +
            'data-action="toggle-promise" data-promise-index="' + idx + '">' +
            '<span class="promise-checkbox" aria-hidden="true">✓</span>' +
            '<span class="promise-text-wrap">' +
              '<span class="promise-text">' + (idx + 1) + ". " + escapeHtml(text) + "</span>" +
              (src ? '<span class="promise-source">(' + escapeHtml(src) + ")</span>" : "") +
            "</span>" +
          "</button>"
        );
      })
      .join("");

    screenRoot.innerHTML =
      '<div class="screen-enter lesson-screen">' +
        '<header class="lesson-topbar">' +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-hub">← ' + escapeHtml(C.labels.hubButton) + "</button>" +
          renderProgressRack(val.id) +
        "</header>" +
        '<section class="lesson-card" style="--value-soft:' + escapeHtml(val.softBg) + ";--value-color:" + escapeHtml(val.color) + ";--value-accent:" + escapeHtml(val.accent) + ';">' +
          '<div class="lesson-header">' +
            '<div class="lesson-value-head">' +
              renderBadgeWithCredit(val, !!state.earned[val.id], true) +
              "<div>" +
                '<div class="lesson-kicker">' + val.order + "번째 핵심 가치</div>" +
                '<h2 class="lesson-title">' + escapeHtml(val.name) + " 약속</h2>" +
              "</div>" +
            "</div>" +
            renderStepTrail(val, "promise") +
          "</div>" +
          '<div class="lesson-body">' +
            '<p class="promise-guide">' + escapeHtml(C.labels.promiseGuide) + "</p>" +
            '<div class="promise-list">' + itemsHtml + "</div>" +
          "</div>" +
          '<footer class="lesson-footer">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="prev-step">← 이전</button>' +
            '<span class="lesson-footer-status">약속 ' + val.promises.length + "개 중 " + checkedCount + "개 체크</span>" +
            '<button type="button" class="clay-btn clay-btn-primary" data-action="earn-badge" ' + (allChecked ? "" : "disabled") + ">" +
              escapeHtml(C.labels.earnBadgeButton) +
            "</button>" +
          "</footer>" +
        "</section>" +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 4: 배지 획득 연출
  // -------------------------------------------------------------------
  function renderBadgeScreen(val) {
    setBackgroundMode(false);
    const earnedCount = getEarnedCount();
    const allDone = isAllEarned();
    const nextVal = C.values.find(function (v) {
      return !state.earned[v.id];
    });

    const beadColors = ["#F9D86B", "#98CEF8", "#F8AFC0", "#9AE3BE", "#C4A7F7", "#FFA9C5"];
    const beads = Array.from({ length: 16 }).map(function (_, i) {
      const angle = (Math.PI * 2 * i) / 16;
      const dist = 140 + (i % 3) * 55;
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist * 0.72);
      const delay = (i % 4) * 40;
      const col = beadColors[i % beadColors.length];
      return (
        '<span class="clay-bead" style="--tx:' + tx + "px;--ty:" + ty + "px;background:" + col + ";animation-delay:" + delay + 'ms;"></span>'
      );
    }).join("");

    const aiBadgeNote =
      val.badge && val.badge.image && val.badge.aiGenerated
        ? '<p class="ai-credit">' + escapeHtml(C.badgeCreditText || C.aiLabelText) + "</p>"
        : "";

    screenRoot.innerHTML =
      '<div class="screen-enter lesson-screen">' +
        '<header class="lesson-topbar">' +
          '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-hub">← ' + escapeHtml(C.labels.hubButton) + "</button>" +
          renderProgressRack(val.id) +
        "</header>" +
        '<section class="lesson-card badge-screen-card" style="--value-soft:' + escapeHtml(val.softBg) + ";--value-color:" + escapeHtml(val.color) + ";--value-accent:" + escapeHtml(val.accent) + ';">' +
          '<div class="confetti-layer" aria-hidden="true">' + beads + "</div>" +
          '<div class="earned-badge-wrap">' +
            renderBadgeChip(val, true, true) +
            aiBadgeNote +
          "</div>" +
          '<h2 class="earned-title">' + escapeHtml(val.name) + " " + escapeHtml(C.labels.badgeEarnedSuffix) + "</h2>" +
          '<p class="earned-sub">' +
            (allDone
              ? "축하해요! 배지 5개를 모두 모았어요. 이제 다짐서를 완성해요!"
              : "지금까지 모은 배지 " + earnedCount + " / " + C.values.length + "개") +
          "</p>" +
          '<div class="earned-actions">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-hub">' +
              escapeHtml(C.labels.hubButton) +
            "</button>" +
            (allDone
              ? '<button type="button" class="clay-btn clay-btn-primary" data-action="go-certificate">' + escapeHtml(C.labels.goCertificateButton) + " →</button>"
              : '<button type="button" class="clay-btn clay-btn-primary" data-action="open-value" data-value-id="' + escapeHtml(nextVal.id) + '">' + escapeHtml(nextVal.name) + " · " + escapeHtml(C.labels.nextValueButton) + " →</button>") +
          "</div>" +
        "</section>" +
      "</div>";
  }

  // -------------------------------------------------------------------
  // 화면 5: 다짐서 (카드형 · 약속 15개 전부 · 이름·서명 · PNG 내려받기)
  // -------------------------------------------------------------------
  function renderCertificateScreen() {
    setBackgroundMode(false);
    const todayStr = getTodayKorean();

    const badgesRow = C.values
      .map(function (v) {
        const earned = !!state.earned[v.id];
        const hasImg = !!(v.badge && v.badge.image);
        const dotInner = hasImg
          ? '<img src="' + escapeHtml(v.badge.image) + '" alt="' + escapeHtml(v.name) + ' 배지" />'
          : earned ? "✓" : "";
        return (
          '<div class="cert-badge-item ' + (earned ? "" : "locked") + '" style="--value-soft:' + escapeHtml(v.softBg) + ";--value-color:" + escapeHtml(v.color) + ';">' +
            '<span class="cert-badge-dot' + (hasImg ? " has-image" : "") + '">' + dotInner + "</span>" +
            "<span>" + escapeHtml(v.name) + "</span>" +
          "</div>"
        );
      })
      .join("");

    const hasAiBadge = C.values.some(function (v) {
      return !!(v.badge && v.badge.image && v.badge.aiGenerated);
    });

    const promisesGrid = C.values
      .map(function (v) {
        const li = v.promises
          .map(function (p, i) {
            return "<li>" + (i + 1) + ". " + escapeHtml(getPromiseText(p)) + "</li>";
          })
          .join("");
        return (
          '<div class="cert-val-col" style="--value-soft:' + escapeHtml(v.softBg) + ";--value-accent:" + escapeHtml(v.accent) + ';">' +
            '<div class="cert-val-heading">' + escapeHtml(v.name) + "</div>" +
            '<ul class="cert-val-list">' + li + "</ul>" +
          "</div>"
        );
      })
      .join("");

    const sigImg = state.signatureDataUrl
      ? '<img id="cert-sig-preview-img" src="' + state.signatureDataUrl + '" alt="서명 미리보기" />'
      : '<img id="cert-sig-preview-img" src="" alt="" style="display:none;" />';

    screenRoot.innerHTML =
      '<div class="screen-enter cert-screen">' +
        '<section class="cert-card-frame" aria-label="다짐서 미리보기">' +
          '<div class="cert-card-inner">' +
            '<header class="cert-header">' +
              '<div class="cert-head-left">' +
                renderEmblem("sm") +
                "<div>" +
                  '<div class="cert-school">' + escapeHtml(C.schoolName) + "</div>" +
                  '<h2 class="cert-title">' + escapeHtml(C.certificate.title) + "</h2>" +
                "</div>" +
              "</div>" +
              '<span class="cert-date">' + escapeHtml(todayStr) + "</span>" +
            "</header>" +
            '<div class="cert-badges-wrap">' +
              '<div class="cert-badges-row">' + badgesRow + "</div>" +
              (hasAiBadge ? '<p class="ai-credit">' + escapeHtml(C.badgeCreditText || C.aiLabelText) + "</p>" : "") +
            "</div>" +
            '<div class="cert-promises-grid">' + promisesGrid + "</div>" +
            '<footer class="cert-bottom">' +
              '<p class="cert-pledge-text">' + escapeHtml(C.certificate.pledgeSentence) + "</p>" +
              '<div class="cert-sign-preview">' +
                '<div class="cert-sign-slot">' +
                  '<span id="cert-name-preview" class="cert-sign-slot-val">' + escapeHtml(state.studentName) + "</span>" +
                  '<span class="cert-sign-slot-label">이름</span>' +
                "</div>" +
                '<div class="cert-sign-slot">' +
                  '<span class="cert-sign-slot-val">' + sigImg + "</span>" +
                  '<span class="cert-sign-slot-label">서명</span>' +
                "</div>" +
              "</div>" +
            "</footer>" +
          "</div>" +
        "</section>" +
        '<aside class="cert-controls" aria-label="이름과 서명 입력">' +
          '<div class="cert-controls-head">' +
            "<h3>다짐서 완성</h3>" +
            '<button type="button" class="clay-btn clay-btn-secondary" style="padding:6px 12px;min-height:36px;font-size:13px;" data-action="go-hub">' +
              escapeHtml(C.labels.hubButton) +
            "</button>" +
          "</div>" +
          '<div class="field-group">' +
            '<label for="student-name-input" class="field-label">이름</label>' +
            '<input id="student-name-input" class="clay-input" type="text" maxlength="20" placeholder="' + escapeHtml(C.certificate.namePlaceholder) + '" value="' + escapeHtml(state.studentName) + '" autocomplete="off" />' +
          "</div>" +
          '<div class="field-group">' +
            '<div class="sign-pad-head">' +
              '<span class="field-label">서명</span>' +
              '<button type="button" class="clay-btn clay-btn-danger" data-action="clear-signature">' + escapeHtml(C.labels.clearSignature) + "</button>" +
            "</div>" +
            '<div class="sign-canvas-wrap">' +
              '<canvas id="signature-canvas" class="sign-canvas" aria-label="서명 그리기 영역"></canvas>' +
              '<span id="sign-hint" class="sign-hint" style="' + (state.signatureDataUrl ? "display:none;" : "") + '">' + escapeHtml(C.labels.signatureGuide) + "</span>" +
            "</div>" +
          "</div>" +
          '<p class="cert-privacy">' + escapeHtml(C.certificate.privacyNote) + "</p>" +
          '<p id="cert-download-msg" class="cert-download-msg">' + escapeHtml(state.downloadMessage) + "</p>" +
          '<button type="button" class="clay-btn clay-btn-primary cert-download-btn" data-action="download-png">' +
            escapeHtml(C.labels.downloadPng) +
          "</button>" +
        "</aside>" +
      "</div>";

    bindCertificateControls();
  }

  // 이름 입력 + 터치/마우스 서명 캔버스 연결
  function bindCertificateControls() {
    const nameInput = document.getElementById("student-name-input");
    const namePreview = document.getElementById("cert-name-preview");
    const sigCanvas = document.getElementById("signature-canvas");
    const sigHint = document.getElementById("sign-hint");
    const sigPreviewImg = document.getElementById("cert-sig-preview-img");

    if (nameInput && namePreview) {
      nameInput.addEventListener("input", function () {
        state.studentName = nameInput.value;
        namePreview.textContent = nameInput.value;
      });
    }

    if (!sigCanvas) return;

    const rect = sigCanvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    sigCanvas.width = Math.max(240, Math.round(rect.width * dpr));
    sigCanvas.height = Math.max(120, Math.round(rect.height * dpr));
    const ctx = sigCanvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "#2d2640";

    // 기존 서명이 있으면 복원
    if (state.signatureDataUrl) {
      const img = new Image();
      img.onload = function () {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = state.signatureDataUrl;
    }

    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    function getPos(evt) {
      const r = sigCanvas.getBoundingClientRect();
      return {
        x: evt.clientX - r.left,
        y: evt.clientY - r.top
      };
    }

    function syncPreview() {
      const dataUrl = sigCanvas.toDataURL("image/png");
      state.signatureDataUrl = dataUrl;
      if (sigPreviewImg) {
        sigPreviewImg.src = dataUrl;
        sigPreviewImg.style.display = "block";
      }
      if (sigHint) {
        sigHint.style.display = "none";
      }
    }

    sigCanvas.addEventListener("pointerdown", function (evt) {
      drawing = true;
      sigCanvas.setPointerCapture(evt.pointerId);
      const p = getPos(evt);
      lastX = p.x;
      lastY = p.y;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "#2d2640";
      ctx.fill();
    });

    sigCanvas.addEventListener("pointermove", function (evt) {
      if (!drawing) return;
      const p = getPos(evt);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      lastX = p.x;
      lastY = p.y;
    });

    function finishDraw() {
      if (!drawing) return;
      drawing = false;
      syncPreview();
    }

    sigCanvas.addEventListener("pointerup", finishDraw);
    sigCanvas.addEventListener("pointercancel", finishDraw);
    sigCanvas.addEventListener("pointerleave", finishDraw);
  }

  // -------------------------------------------------------------------
  // 다짐서 1600×1000(16:10) 카드형 PNG 직접 그려서 내려받기
  // (외부 서버·storage 없음, file:// 환경에서도 안전하게 작동)
  // -------------------------------------------------------------------
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const words = String(text || "").split(" ");
    const lines = [];
    let current = "";
    words.forEach(function (word) {
      const test = current ? current + " " + word : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          // 아주 긴 단어는 글자 단위로 줄바꿈
          let chunk = "";
          for (let i = 0; i < word.length; i++) {
            const ch = word[i];
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    });
    if (current) lines.push(current);
    return lines;
  }

  function loadOptionalImage(src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function downloadCertificatePng() {
    const emblemPromise = loadOptionalImage(C.emblem && C.emblem.image ? C.emblem.image : "");
    const badgePromises = C.values.map(function (v) {
      return loadOptionalImage(v.badge && v.badge.image ? v.badge.image : "");
    });
    const sigPromise = loadOptionalImage(state.signatureDataUrl || "");

    Promise.all([emblemPromise, sigPromise].concat(badgePromises)).then(function (loaded) {
      const emblemImg = loaded[0];
      const sigImg = loaded[1];
      const badgeImgs = loaded.slice(2);

      function buildCanvas(includeExternalAssets) {
        const W = 1600;
        const H = 1000;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");

        // 1) 파스텔 그라데이션 바깥 배경
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, "#FFDCEB");
        bgGrad.addColorStop(0.5, "#E6DCFF");
        bgGrad.addColorStop(1, "#CFEAFF");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // 2) 흰색 카드형 다짐서 본체
        ctx.save();
        ctx.shadowColor = "rgba(72, 54, 118, 0.16)";
        ctx.shadowBlur = 36;
        ctx.shadowOffsetY = 14;
        roundRectPath(ctx, 48, 44, W - 96, H - 88, 42);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.restore();

        // 안쪽 장식 테두리
        roundRectPath(ctx, 68, 64, W - 136, H - 128, 30);
        ctx.strokeStyle = "#EFEAF9";
        ctx.lineWidth = 4;
        ctx.stroke();

        // 3) 상단 교표 자리 · 학교명 · 제목 · 날짜
        roundRectPath(ctx, 102, 92, 86, 86, 22);
        ctx.fillStyle = includeExternalAssets && emblemImg ? "#FFFFFF" : "#E1E4EC";
        ctx.fill();
        if (includeExternalAssets && emblemImg) {
          ctx.drawImage(emblemImg, 106, 96, 78, 78);
        } else {
          ctx.fillStyle = "#555A6B";
          ctx.font = "700 22px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText((C.emblem && C.emblem.label) || "교표", 145, 136);
        }

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#5B439B";
        ctx.font = "700 28px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.fillText(C.schoolName, 212, 96);

        ctx.fillStyle = "#2D2640";
        ctx.font = "700 46px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.fillText(C.certificate.title, 212, 132);

        ctx.textAlign = "right";
        ctx.fillStyle = "#5C5373";
        ctx.font = "700 26px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.fillText(getTodayKorean(), W - 106, 126);

        // 4) 모은 배지 5개
        const badgeRowY = 200;
        const contentW = W - 204;
        const gap = 18;
        const colW = (contentW - gap * 4) / 5;

        C.values.forEach(function (v, idx) {
          const bx = 102 + idx * (colW + gap);
          const earned = !!state.earned[v.id];
          const bImg = badgeImgs[idx];

          roundRectPath(ctx, bx, badgeRowY, colW, 76, 22);
          ctx.fillStyle = earned ? v.softBg : "#ECEEF3";
          ctx.fill();

          if (includeExternalAssets && bImg) {
            ctx.save();
            if (!earned) {
              ctx.filter = "grayscale(100%) opacity(0.68)";
            }
            ctx.drawImage(bImg, bx + 14, badgeRowY + 7, 62, 62);
            ctx.restore();
          } else {
            roundRectPath(ctx, bx + 18, badgeRowY + 14, 48, 48, 16);
            ctx.fillStyle = earned ? v.color : "#C8CDD8";
            ctx.fill();
            if (earned) {
              ctx.fillStyle = v.accent;
              ctx.font = "800 26px 'Noto Sans KR', sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText("✓", bx + 42, badgeRowY + 39);
            }
          }

          ctx.fillStyle = earned ? "#2D2640" : "#6F7484";
          ctx.font = "700 26px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(v.name, bx + 84, badgeRowY + 39);
        });

        // 배지 줄 아래 작은 회색 출처 표시
        const hasAiBadge = C.values.some(function (v) {
          return !!(v.badge && v.badge.image && v.badge.aiGenerated);
        });
        if (hasAiBadge) {
          ctx.fillStyle = "#777185";
          ctx.font = "500 16px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(C.badgeCreditText || C.aiLabelText, W / 2, badgeRowY + 84);
        }

        // 5) 가치별 약속 15개 (출처 없이 전부, 5열 × 3개)
        const gridY = hasAiBadge ? 314 : 302;
        const gridH = hasAiBadge ? 436 : 448;
        C.values.forEach(function (v, idx) {
          const cx = 102 + idx * (colW + gap);

          roundRectPath(ctx, cx, gridY, colW, gridH, 24);
          ctx.fillStyle = v.softBg;
          ctx.fill();

          // 제목
          ctx.fillStyle = v.accent;
          ctx.font = "700 26px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(v.name, cx + colW / 2, gridY + 18);

          // 점선
          ctx.save();
          ctx.strokeStyle = "rgba(72, 54, 118, 0.16)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(cx + 16, gridY + 58);
          ctx.lineTo(cx + colW - 16, gridY + 58);
          ctx.stroke();
          ctx.restore();

          // 약속 3개 (출처 없이)
          ctx.fillStyle = "#2D2640";
          ctx.font = "600 17.5px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          let textY = gridY + 74;
          v.promises.forEach(function (p, pIdx) {
            const pText = getPromiseText(p);
            const lines = wrapKoreanText(ctx, (pIdx + 1) + ". " + pText, colW - 30);
            lines.forEach(function (line) {
              if (textY < gridY + gridH - 22) {
                ctx.fillText(line, cx + 15, textY);
                textY += 24;
              }
            });
            textY += 16;
          });
        });

        // 6) 하단 다짐 문구 + 이름 + 서명
        ctx.strokeStyle = "#ECE8F6";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(102, 776);
        ctx.lineTo(W - 102, 776);
        ctx.stroke();

        ctx.fillStyle = "#3F3658";
        ctx.font = "700 23px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        const pledgeLines = wrapKoreanText(ctx, C.certificate.pledgeSentence, 840);
        let py = 808;
        pledgeLines.forEach(function (line) {
          ctx.fillText(line, 102, py);
          py += 32;
        });

        // 이름 선
        const nameX = 1000;
        const lineY = 868;
        ctx.strokeStyle = "#9D95B8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nameX, lineY);
        ctx.lineTo(nameX + 220, lineY);
        ctx.stroke();
        ctx.fillStyle = "#2D2640";
        ctx.font = "700 28px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(state.studentName || "", nameX + 110, lineY - 8);
        ctx.fillStyle = "#767085";
        ctx.font = "700 18px 'Noto Sans KR', sans-serif";
        ctx.textBaseline = "top";
        ctx.fillText("이름", nameX + 110, lineY + 10);

        // 서명 선
        const sigX = 1260;
        const sigW = 230;
        ctx.strokeStyle = "#9D95B8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sigX, lineY);
        ctx.lineTo(sigX + sigW, lineY);
        ctx.stroke();
        ctx.fillStyle = "#767085";
        ctx.font = "700 18px 'Noto Sans KR', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText("서명", sigX + sigW / 2, lineY + 10);

        if (sigImg) {
          const aspect = sigImg.width / Math.max(1, sigImg.height);
          const targetH = 84;
          const targetW = Math.min(sigW - 10, targetH * aspect);
          const drawX = sigX + (sigW - targetW) / 2;
          const drawY = lineY - targetH - 4;
          ctx.drawImage(sigImg, drawX, drawY, targetW, targetH);
        }

        return canvas.toDataURL("image/png");
      }

      let dataUrl = "";
      try {
        dataUrl = buildCanvas(true);
      } catch (_err) {
        // file:// 환경 등에서 외부 이미지로 캔버스가 잠길 때 안전한 기본 도형으로 저장
        dataUrl = buildCanvas(false);
      }

      const link = document.createElement("a");
      link.download = C.certificate.downloadFileName || "다짐서.png";
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      state.downloadMessage = C.labels.downloadSuccess;
      const msgEl = document.getElementById("cert-download-msg");
      if (msgEl) {
        msgEl.textContent = state.downloadMessage;
      }
    });
  }

  // -------------------------------------------------------------------
  // 화면 6: 인쇄용 스티커 2종 (디벗 부착용 이름표 + 실천 점검용 A4 시트)
  // -------------------------------------------------------------------
  function renderStickerScreen() {
    setBackgroundMode(false);
    const S = C.stickers || {};
    const rows = S.sheetRows || 6;
    const badgeCredit = C.badgeCreditText || C.aiLabelText;

    const nameplateBadgesHtml = C.values
      .map(function (v) {
        return (
          '<div class="nameplate-badge-cell" style="--value-soft:' + escapeHtml(v.softBg) + ';">' +
            '<img src="' + escapeHtml(v.badge.image) + '" alt="' + escapeHtml(v.name) + ' 배지" />' +
            '<span class="nameplate-badge-label">' + escapeHtml(v.name) + "</span>" +
          "</div>"
        );
      })
      .join("");

    const colLabelsHtml = C.values
      .map(function (v) {
        return "<span>" + escapeHtml(v.name) + "</span>";
      })
      .join("");

    let gridImgsHtml = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < C.values.length; c++) {
        const v = C.values[c];
        gridImgsHtml += '<img src="' + escapeHtml(v.badge.image) + '" alt="' + escapeHtml(v.name) + ' 스티커" />';
      }
    }

    const emblemHtml =
      C.emblem && C.emblem.image
        ? '<img class="nameplate-emblem" src="' + escapeHtml(C.emblem.image) + '" alt="' + escapeHtml(C.emblem.label) + '" />'
        : "";

    screenRoot.innerHTML =
      '<div class="screen-enter sticker-screen">' +
        '<header class="sticker-topbar">' +
          '<div class="sticker-topbar-left">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="go-start">← ' + escapeHtml(C.labels.homeButton) + "</button>" +
            '<h2 class="sticker-topbar-title">' + escapeHtml(S.screenTitle || "인쇄용 스티커") + "</h2>" +
            '<span id="sticker-status-msg" class="sticker-status-msg">' + escapeHtml(state.stickerMessage || "") + "</span>" +
          "</div>" +
          '<div class="sticker-topbar-actions">' +
            '<button type="button" class="clay-btn clay-btn-secondary" data-action="print-stickers">' + escapeHtml(S.printButton || "인쇄") + "</button>" +
            '<button type="button" class="clay-btn clay-btn-primary" style="font-size:clamp(14px,2.2cqh,19px);padding:8px 20px;min-height:42px;" data-action="download-stickers">' + escapeHtml(S.downloadButton || "PNG로 저장") + "</button>" +
          "</div>" +
        "</header>" +
        '<div class="sticker-grid-area">' +
          '<section class="sticker-panel sticker-panel-nameplate">' +
            '<h3 class="sticker-section-label">' + escapeHtml(S.nameplateTitle || "1. 디벗 부착용 이름표") + '<span class="sticker-section-sub">가로로 긴 스티커</span></h3>' +
            '<div class="sticker-preview-well">' +
              '<div class="nameplate-sticker">' +
                '<div class="nameplate-top">' +
                  '<div class="nameplate-brand">' +
                    emblemHtml +
                    '<div class="nameplate-school-title">' +
                      '<span class="nameplate-school">' + escapeHtml(C.schoolName) + "</span>" +
                      '<span class="nameplate-promise-name">' + escapeHtml(C.appTitle) + "</span>" +
                    "</div>" +
                  "</div>" +
                  '<div class="nameplate-blank">' +
                    '<span class="blank-line short"></span><span>학년</span>' +
                    '<span class="blank-line short"></span><span>반</span>' +
                    '<span class="blank-line short"></span><span>번</span>' +
                    '<span>이름</span><span class="blank-line name"></span>' +
                  "</div>" +
                "</div>" +
                '<div class="nameplate-badges-row">' + nameplateBadgesHtml + "</div>" +
                '<p class="nameplate-credit">' + escapeHtml(badgeCredit) + "</p>" +
              "</div>" +
            "</div>" +
          "</section>" +
          '<section class="sticker-panel sticker-panel-a4">' +
            '<h3 class="sticker-section-label">' + escapeHtml(S.sheetTitle || "2. 실천 점검용 스티커 (A4)") + '<span class="sticker-section-sub">5종 × ' + rows + "줄</span></h3>" +
            '<div class="sticker-preview-well">' +
              '<div class="a4-sheet-sticker">' +
                '<div class="a4-sheet-head">' + escapeHtml(C.schoolName) + " " + escapeHtml(C.appTitle) + " · " + escapeHtml(S.sheetHeaderText || "실천 점검용 스티커") + "</div>" +
                '<div class="a4-sheet-cols">' + colLabelsHtml + "</div>" +
                '<div class="a4-sheet-grid">' + gridImgsHtml + "</div>" +
                '<p class="a4-sheet-credit">' + escapeHtml(badgeCredit) + "</p>" +
              "</div>" +
            "</div>" +
          "</section>" +
        "</div>" +
      "</div>";
  }

  function triggerDataUrlDownload(dataUrl, fileName) {
    const link = document.createElement("a");
    link.download = fileName;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // 스티커 2종을 각각 화면과 똑같은 고해상도 PNG 파일로 내려받기
  function downloadStickersPng() {
    const S = C.stickers || {};
    const rows = S.sheetRows || 6;
    const badgeCredit = C.badgeCreditText || C.aiLabelText;

    const emblemPromise = loadOptionalImage(C.emblem && C.emblem.image ? C.emblem.image : "");
    const badgePromises = C.values.map(function (v) {
      return loadOptionalImage(v.badge && v.badge.image ? v.badge.image : "");
    });

    Promise.all([emblemPromise].concat(badgePromises)).then(function (loaded) {
      const emblemImg = loaded[0];
      const badgeImgs = loaded.slice(1);

      function buildNameplateUrl(useImages) {
        const W = 1800;
        const H = 640;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");

        // 배경(흰 칼선이 보이게 아주 옅은 회색 여백)
        ctx.fillStyle = "#ECEFF4";
        ctx.fillRect(0, 0, W, H);

        // 흰색 가로 이름표 본체 + 점선 절단선
        roundRectPath(ctx, 26, 26, W - 52, H - 52, 48);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.save();
        ctx.strokeStyle = "#B2A8CE";
        ctx.lineWidth = 6;
        ctx.setLineDash([18, 12]);
        ctx.stroke();
        ctx.restore();

        // 위 줄: 교표 · 학교명 · 약속 이름
        const topY = 66;
        if (useImages && emblemImg) {
          ctx.drawImage(emblemImg, 84, topY, 108, 108);
        } else {
          roundRectPath(ctx, 84, topY, 108, 108, 22);
          ctx.fillStyle = "#E1E4EC";
          ctx.fill();
          ctx.fillStyle = "#555A6B";
          ctx.font = "700 28px 'Noto Sans KR', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("교표", 138, topY + 54);
        }

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#5B439B";
        ctx.font = "700 36px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.fillText(C.schoolName, 218, topY + 8);

        ctx.fillStyle = "#2D2640";
        ctx.font = "700 48px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.fillText(C.appTitle, 218, topY + 52);

        // 위 줄 오른쪽: 손으로 쓸 빈칸 (__학년 __반 __번 이름______)
        ctx.font = "700 38px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.fillStyle = "#2D2640";
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        const baseY = topY + 84;
        let x = 920;
        ctx.strokeStyle = "#5C5373";
        ctx.lineWidth = 4;

        // __학년
        ctx.beginPath(); ctx.moveTo(x, baseY + 4); ctx.lineTo(x + 76, baseY + 4); ctx.stroke();
        ctx.fillText("학년", x + 84, baseY); x += 174;
        // __반
        ctx.beginPath(); ctx.moveTo(x, baseY + 4); ctx.lineTo(x + 76, baseY + 4); ctx.stroke();
        ctx.fillText("반", x + 84, baseY); x += 138;
        // __번
        ctx.beginPath(); ctx.moveTo(x, baseY + 4); ctx.lineTo(x + 76, baseY + 4); ctx.stroke();
        ctx.fillText("번", x + 84, baseY); x += 142;
        // 이름 ______
        ctx.fillText("이름", x, baseY); x += 88;
        ctx.beginPath(); ctx.moveTo(x, baseY + 4); ctx.lineTo(1710, baseY + 4); ctx.stroke();

        // 구분 점선
        ctx.save();
        ctx.strokeStyle = "#E2DCED";
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(84, 206);
        ctx.lineTo(W - 84, 206);
        ctx.stroke();
        ctx.restore();

        // 아래 줄: 배지 5개 나란히 + 가치 이름
        const cellGap = 28;
        const cellW = (W - 168 - cellGap * 4) / 5;
        const cellY = 234;
        const cellH = 324;

        C.values.forEach(function (v, idx) {
          const cx = 84 + idx * (cellW + cellGap);
          roundRectPath(ctx, cx, cellY, cellW, cellH, 32);
          ctx.fillStyle = v.softBg;
          ctx.fill();

          const bImg = badgeImgs[idx];
          const bSize = 224;
          const bx = cx + (cellW - bSize) / 2;
          const by = cellY + 20;
          if (useImages && bImg) {
            ctx.drawImage(bImg, bx, by, bSize, bSize);
          } else {
            roundRectPath(ctx, bx + 20, by + 20, bSize - 40, bSize - 40, 40);
            ctx.fillStyle = v.color;
            ctx.fill();
          }

          ctx.fillStyle = "#2D2640";
          ctx.font = "700 40px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(v.name, cx + cellW / 2, cellY + cellH - 42);
        });

        // 하단 작은 회색 표시
        ctx.fillStyle = "#777185";
        ctx.font = "500 22px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeCredit, W / 2, H - 56);

        return canvas.toDataURL("image/png");
      }

      function buildSheetUrl(useImages) {
        // A4 세로 (210 × 297 mm @ 200 DPI)
        const W = 1654;
        const H = 2339;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");

        // 배지 흰 칼선이 또렷이 보이는 연한 회색 단색 바탕
        ctx.fillStyle = "#E5E9EE";
        ctx.fillRect(0, 0, W, H);

        // 시트 상단 제목
        ctx.fillStyle = "#342D49";
        ctx.font = "700 44px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(C.schoolName + " " + C.appTitle + " · " + (S.sheetHeaderText || "실천 점검용 스티커"), W / 2, 58);

        // 열별 가치 이름
        const padX = 72;
        const cols = C.values.length;
        const colW = (W - padX * 2) / cols;
        ctx.fillStyle = "#4F4668";
        ctx.font = "700 32px 'Jua', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        C.values.forEach(function (v, idx) {
          ctx.fillText(v.name, padX + colW * (idx + 0.5), 130);
        });

        // 5종 × 6줄 반복 배치 (총 30개)
        const gridTop = 192;
        const gridBottom = H - 110;
        const rowH = (gridBottom - gridTop) / rows;
        const bSize = Math.min(colW * 0.88, rowH * 0.88);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const v = C.values[c];
            const bImg = badgeImgs[c];
            const cx = padX + colW * (c + 0.5);
            const cy = gridTop + rowH * (r + 0.5);
            if (useImages && bImg) {
              ctx.drawImage(bImg, cx - bSize / 2, cy - bSize / 2, bSize, bSize);
            } else {
              roundRectPath(ctx, cx - bSize * 0.42, cy - bSize * 0.42, bSize * 0.84, bSize * 0.84, 34);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              roundRectPath(ctx, cx - bSize * 0.36, cy - bSize * 0.36, bSize * 0.72, bSize * 0.72, 26);
              ctx.fillStyle = v.color;
              ctx.fill();
            }
          }
        }

        // 시트 맨 아래 작은 회색 글씨
        ctx.fillStyle = "#6B7280";
        ctx.font = "500 28px 'Noto Sans KR', 'Malgun Gothic', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(badgeCredit, W / 2, H - 46);

        return canvas.toDataURL("image/png");
      }

      let nameplateUrl = "";
      let sheetUrl = "";
      try {
        nameplateUrl = buildNameplateUrl(true);
        sheetUrl = buildSheetUrl(true);
      } catch (_err) {
        nameplateUrl = buildNameplateUrl(false);
        sheetUrl = buildSheetUrl(false);
      }

      triggerDataUrlDownload(nameplateUrl, S.nameplateFileName || "정덕초_디벗_이름표_스티커.png");
      window.setTimeout(function () {
        triggerDataUrlDownload(sheetUrl, S.sheetFileName || "정덕초_실천점검_스티커_A4.png");
      }, 350);

      state.stickerMessage = S.downloadSuccess || "스티커 2종 PNG 파일을 내려받았어요!";
      const msgEl = document.getElementById("sticker-status-msg");
      if (msgEl) {
        msgEl.textContent = state.stickerMessage;
      }
    });
  }

  // -------------------------------------------------------------------
  // 전체 렌더링 & 이벤트 위임
  // -------------------------------------------------------------------
  function render() {
    clearComicTimer();
    removeDragGhost();
    if (state.view === "start") {
      renderStartScreen();
      return;
    }
    if (state.view === "comics") {
      renderComicArchiveScreen();
      return;
    }
    if (state.view === "missions") {
      renderMissionArchiveScreen();
      return;
    }
    if (state.view === "stickers") {
      renderStickerScreen();
      return;
    }
    if (state.view === "hub") {
      renderHubScreen();
      return;
    }
    if (state.view === "certificate") {
      renderCertificateScreen();
      return;
    }

    const val = getValueById(state.activeValueId);
    if (state.view === "comic") {
      renderComicScreen(val);
    } else if (state.view === "explain") {
      renderExplainScreen(val);
    } else if (state.view === "mission") {
      renderMissionScreen(val);
    } else if (state.view === "promise") {
      renderPromiseScreen(val);
    } else if (state.view === "badge") {
      renderBadgeScreen(val);
    } else {
      renderStartScreen();
    }
  }

  screenRoot.addEventListener("click", function (evt) {
    const btn = evt.target.closest("[data-action]");
    if (!btn || btn.disabled) return;

    const action = btn.getAttribute("data-action");

    if (action === "go-start") {
      state.comicReturnView = null;
      state.missionReturnView = null;
      state.view = "start";
      render();
      return;
    }

    if (action === "go-comics") {
      state.comicReturnView = null;
      state.missionReturnView = null;
      state.comicIndex = 0;
      state.view = "comics";
      render();
      return;
    }

    if (action === "go-missions") {
      state.comicReturnView = null;
      state.missionReturnView = null;
      state.view = "missions";
      render();
      return;
    }

    if (action === "play-mission") {
      const valueId = btn.getAttribute("data-value-id");
      const val = getValueById(valueId);
      if (val && val.mission) {
        state.activeValueId = val.id;
        state.comicReturnView = null;
        state.missionReturnView = "missions";
        delete state.missionArchiveState[val.id];
        state.view = "mission";
        render();
      }
      return;
    }

    if (action === "watch-comic") {
      const valueId = btn.getAttribute("data-value-id");
      const val = getValueById(valueId);
      if (Array.isArray(val.comic) && val.comic.length > 0) {
        state.activeValueId = val.id;
        state.comicIndex = 0;
        state.comicReturnView = "comics";
        state.missionReturnView = null;
        state.view = "comic";
        render();
      }
      return;
    }

    if (action === "go-hub") {
      state.comicReturnView = null;
      state.missionReturnView = null;
      state.view = "hub";
      render();
      return;
    }

    if (action === "go-certificate") {
      state.comicReturnView = null;
      state.missionReturnView = null;
      state.downloadMessage = "";
      state.view = "certificate";
      render();
      return;
    }

    if (action === "open-value") {
      const valueId = btn.getAttribute("data-value-id");
      const val = getValueById(valueId);
      const steps = getStepsForValue(val);
      state.comicReturnView = null;
      state.missionReturnView = null;
      state.activeValueId = val.id;
      state.comicIndex = 0;
      state.view = steps[0];
      render();
      return;
    }

    if (action === "next-step") {
      const val = getValueById(state.activeValueId);
      const steps = getStepsForValue(val);
      const idx = steps.indexOf(state.view);
      if (idx >= 0 && idx < steps.length - 1) {
        state.view = steps[idx + 1];
        render();
      }
      return;
    }

    if (action === "prev-step") {
      const val = getValueById(state.activeValueId);
      const steps = getStepsForValue(val);
      const idx = steps.indexOf(state.view);
      if (idx > 0) {
        if (steps[idx - 1] === "comic") {
          state.comicIndex = 0;
        }
        state.view = steps[idx - 1];
        render();
      } else {
        state.view = "hub";
        render();
      }
      return;
    }

    if (action === "pick-mission-card") {
      const val = getValueById(state.activeValueId);
      const m = val.mission;
      if (!m || !Array.isArray(m.items)) return;
      const cardIdx = Number(btn.getAttribute("data-card-index"));
      const item = m.items[cardIdx];
      if (!item) return;

      const store = getMissionStore();
      const prev = store[val.id] || { foundIndexes: [], wrongIndex: -1, solved: false };
      if (prev.solved) return;

      const found = Array.isArray(prev.foundIndexes) ? prev.foundIndexes.slice() : [];
      const requiredCount = m.requiredCount || m.items.filter(function (it) { return !!it.isCorrect; }).length;

      if (item.isCorrect) {
        if (found.indexOf(cardIdx) === -1) found.push(cardIdx);
        store[val.id] = { foundIndexes: found, wrongIndex: -1, solved: found.length >= requiredCount };
      } else {
        store[val.id] = { foundIndexes: found, wrongIndex: cardIdx, solved: false };
      }
      render();
      return;
    }

    if (action === "close-notif") {
      const val = getValueById(state.activeValueId);
      const m = val.mission;
      if (!m || !Array.isArray(m.items)) return;
      const nIdx = Number(btn.getAttribute("data-notif-index"));
      const item = m.items[nIdx];
      if (!item) return;

      const store = getMissionStore();
      const prev = store[val.id] || { closedIndexes: [], wrongIndex: -1, solved: false };
      if (prev.solved) return;

      const closed = Array.isArray(prev.closedIndexes) ? prev.closedIndexes.slice() : [];
      const requiredCount = m.requiredCount || m.items.filter(function (it) { return !!it.shouldClose; }).length;

      if (item.shouldClose) {
        if (closed.indexOf(nIdx) === -1) closed.push(nIdx);
        store[val.id] = { closedIndexes: closed, wrongIndex: -1, solved: closed.length >= requiredCount };
      } else {
        store[val.id] = { closedIndexes: closed, wrongIndex: nIdx, solved: false };
      }
      render();
      return;
    }

    if (action === "pick-chat-reply") {
      const val = getValueById(state.activeValueId);
      const m = val.mission;
      if (!m || !Array.isArray(m.items)) return;
      const rIdx = Number(btn.getAttribute("data-reply-index"));
      const item = m.items[rIdx];
      if (!item) return;

      const store = getMissionStore();
      if (store[val.id] && store[val.id].solved) return;

      if (item.isCorrect) {
        store[val.id] = { pickedIndex: rIdx, wrongIndex: -1, solved: true };
      } else {
        store[val.id] = { pickedIndex: -1, wrongIndex: rIdx, solved: false };
      }
      render();
      return;
    }

    if (action === "mask-photo-spot") {
      const val = getValueById(state.activeValueId);
      const m = val.mission;
      if (!m || !Array.isArray(m.items)) return;
      const sIdx = Number(btn.getAttribute("data-spot-index"));
      const item = m.items[sIdx];
      if (!item) return;

      const store = getMissionStore();
      const prev = store[val.id] || { maskedIndexes: [], wrongIndex: -1, solved: false };
      if (prev.solved) return;

      const masked = Array.isArray(prev.maskedIndexes) ? prev.maskedIndexes.slice() : [];
      const requiredCount = m.requiredCount || m.items.filter(function (it) { return !!it.shouldMask; }).length;

      if (item.shouldMask) {
        if (masked.indexOf(sIdx) === -1) masked.push(sIdx);
        store[val.id] = { maskedIndexes: masked, wrongIndex: -1, solved: masked.length >= requiredCount };
      } else {
        store[val.id] = { maskedIndexes: masked, wrongIndex: sIdx, solved: false };
      }
      render();
      return;
    }

    if (action === "drop-on-slot") {
      const val = getValueById(state.activeValueId);
      const m = val.mission;
      if (!m || m.type !== "drag-sources") return;
      const store = getMissionStore();
      const prev = store[val.id] || { placements: {}, selectedChipId: "", wrongChipId: "", wrongSlotId: "", solved: false };
      if (prev.solved || !prev.selectedChipId) return;
      const slotId = btn.getAttribute("data-slot-id");
      attemptPlaceSource(val, prev.selectedChipId, slotId);
      return;
    }

    if (action === "pick-mission") {
      const val = getValueById(state.activeValueId);
      const choiceIdx = Number(btn.getAttribute("data-choice-index"));
      const choice = val.mission.choices[choiceIdx];
      state.missionState[val.id] = {
        selectedIndex: choiceIdx,
        solved: !!choice.isCorrect
      };
      render();
      return;
    }

    if (action === "toggle-promise") {
      const val = getValueById(state.activeValueId);
      const pIdx = Number(btn.getAttribute("data-promise-index"));
      state.checks[val.id][pIdx] = !state.checks[val.id][pIdx];
      render();
      return;
    }

    if (action === "earn-badge") {
      const val = getValueById(state.activeValueId);
      state.earned[val.id] = true;
      state.view = "badge";
      render();
      return;
    }

    if (action === "clear-signature") {
      state.signatureDataUrl = "";
      state.downloadMessage = "";
      const sigCanvas = document.getElementById("signature-canvas");
      if (sigCanvas) {
        const ctx = sigCanvas.getContext("2d");
        ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      }
      const sigHint = document.getElementById("sign-hint");
      if (sigHint) sigHint.style.display = "flex";
      const sigPreviewImg = document.getElementById("cert-sig-preview-img");
      if (sigPreviewImg) {
        sigPreviewImg.src = "";
        sigPreviewImg.style.display = "none";
      }
      return;
    }

    if (action === "download-png") {
      downloadCertificatePng();
      return;
    }

    if (action === "go-stickers") {
      state.stickerMessage = "";
      state.view = "stickers";
      render();
      return;
    }

    if (action === "print-stickers") {
      window.print();
      return;
    }

    if (action === "download-stickers") {
      downloadStickersPng();
      return;
    }
  });

  // 초기 화면 시작
  render();
})();
