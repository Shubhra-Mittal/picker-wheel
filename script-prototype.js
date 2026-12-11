window.onload = function () {
  console.log("Prototype script.js loaded ✅");

  // Load rewards from localStorage or default
  let rewards = JSON.parse(localStorage.getItem("rewards")) || [
    "Ice Cream",
    "Movie Night",
    "Bubble Tea",
    "Dance Break",
  ];

  const container = document.querySelector(".wheel-container");
  let wheel;
  let isSpinning = false;
  let winIndex = -1; // index of the item that just won

  // Adjust font size dynamically based on slice count
  function getFontSizeForSlices(count) {
    const sliceAngle = 360 / count;
    if (sliceAngle >= 60) return 22;
    if (sliceAngle >= 45) return 20;
    if (sliceAngle >= 30) return 18;
    if (sliceAngle >= 20) return 16;
    return 14;
  }

  // Generate pastel colors for slices
  const baseColors = ["#dbd5f9", "#c9c3f3", "#bbb3ed"];

  function getNonRepeatingColors(length) {
    const colors = [];
    let lastColor = null;
    for (let i = 0; i < length; i++) {
      const options = baseColors.filter((c) => c !== lastColor);
      const chosen = options[Math.floor(Math.random() * options.length)];
      colors.push(chosen);
      lastColor = chosen;
    }
    return colors;
  }

  // Build the wheel
  function createWheel() {
    const dynamicFontSize = getFontSizeForSlices(rewards.length);
    const backgroundColors = getNonRepeatingColors(rewards.length);

    const props = {
      radius: 1,
      isInteractive: true,
      pointerAngle: 0,
      items: rewards.map((reward) => ({ label: reward })),
      itemLabelColors: ["#333"],
      itemBackgroundColors: backgroundColors,

      itemLabelFont: "Quicksand, sans-serif",
      itemLabelFontSizeMax: dynamicFontSize,
      itemLabelStrokeColor: "#333",
      itemLabelStrokeWidth: 0.25,
      itemLabelAlign: "center",
      itemLabelRadius: 0.55,
      itemLabelRadiusMax: 0.08,
      itemLabelRotation: 0,
      itemLabelBaselineOffset: -0.2,

      borderColor: "#8f84ed",
      borderWidth: 2,
      lineColor: "#8f84ed",
      lineWidth: 1.5,
    };

    container.innerHTML = "";
    wheel = new spinWheel.Wheel(container, props);
    wheel.rotation = Math.random() * 2 * Math.PI;

    isSpinning = false;

    document.getElementById("spinButton").onclick = () => {
      if (isSpinning || rewards.length === 0) return;
      isSpinning = true;

      // Pick the winner up front with real randomness, then animate to it.
      // (The old wheel.spin(400) was clamped to the library's max speed of
      // 300 every time, so every spin travelled the exact same distance and
      // the result was predictable.)
      const winner = Math.floor(Math.random() * rewards.length);
      const duration = 3500 + Math.random() * 2500; // 3.5s - 6s
      const extraRevolutions = 3 + Math.floor(Math.random() * 4); // 3 - 6
      // isCenter = false -> land at a random point inside the slice
      wheel.spinToItem(winner, duration, false, extraRevolutions, 1);
    };

    wheel.onRest = () => {
      isSpinning = false;
      const index = wheel.getCurrentIndex();
      if (index < 0 || index >= rewards.length) return;
      winIndex = index;
      const rewardWon = rewards[index];
      document.getElementById("rewardText").textContent = rewardWon;
      document.getElementById("winPopupModal").style.display = "flex";

      // Confetti celebration
      const confettiCanvas = document.getElementById("confettiCanvas");
      const myConfetti = confetti.create(confettiCanvas, {
        resize: true,
        useWorker: true,
      });
      myConfetti({
        particleCount: 200,
        startVelocity: 60,
        spread: 90,
        ticks: 80,
        origin: { y: 0.7 },
      });
    };
  }

  // Display rewards in the panel
  function displayRewards() {
    const rewardList = document.getElementById("rewardList");
    rewardList.innerHTML = "";

    rewards.forEach((reward, index) => {
      const li = document.createElement("li");
      li.textContent = reward;

      const deleteBtn = document.createElement("button");
      deleteBtn.textContent = "✕";
      deleteBtn.onclick = () => {
        rewards.splice(index, 1);
        localStorage.setItem("rewards", JSON.stringify(rewards));
        displayRewards();
        createWheel();
      };

      li.appendChild(deleteBtn);
      rewardList.appendChild(li);
    });
  }

  // ---- Adding items (single, or a whole pasted list) ----

  // Turn pasted text into clean items: one per line, with bullets,
  // numbering and checkboxes stripped off.
  function parseList(text) {
    return text
      .split(/\r?\n|\u2028|\u2029/)
      .map((line) =>
        line
          .trim()
          // checkboxes: [ ] [x] - [ ] etc.
          .replace(/^(?:[-*+]\s*)?\[[ xX✓✔]?\]\s*/, "")
          // bullets: - * + • · ▪ ◦ ○ ● ■ □ ➤ ➢ ► ‣ – — ✓ ✔
          .replace(/^[-*+•·▪◦○●■□➤➢►‣–—✓✔]+\s+/, "")
          // numbering: 1. 1) (1) 1: 1 -   (needs a number so "2024 plan" stays)
          .replace(/^\(?\d{1,3}[.):]\s+/, "")
          .replace(/^\d{1,3}\s+[-–—]\s+/, "")
          // lettered: a) (a)   (not "A." so names like "A. Rahman" survive)
          .replace(/^\(?[a-zA-Z]\)\s+/, "")
          .trim()
      )
      .filter((item) => item.length > 0);
  }

  function addRewards(items) {
    if (!items.length) return;
    rewards.push(...items);
    localStorage.setItem("rewards", JSON.stringify(rewards));
    displayRewards();
    createWheel();
  }

  const newRewardInput = document.getElementById("newRewardInput");

  // Pasting a multi-line list -> split it into items automatically
  newRewardInput.addEventListener("paste", (event) => {
    const text = (event.clipboardData || window.clipboardData).getData("text");
    if (/\r|\n|\u2028|\u2029/.test(text)) {
      event.preventDefault(); // stop the browser flattening it into one line
      addRewards(parseList(text));
      newRewardInput.value = "";
    }
    // single-line paste behaves as before (goes into the box, Enter adds it)
  });

  // Add typed item on Enter
  newRewardInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      const items = parseList(event.target.value);
      if (items.length) {
        addRewards(items);
        event.target.value = "";
      }
    }
  });

  // Close win popup
  document.getElementById("closeWinPopup").onclick = () => {
    document.getElementById("winPopupModal").style.display = "none";
  };

  // Remove reward from popup
  document.getElementById("removeRewardBtn").onclick = () => {
    // remove by the winning index, not by name, so duplicates are safe
    const index = winIndex;
    if (index >= 0 && index < rewards.length) {
      rewards.splice(index, 1);
      winIndex = -1;
      localStorage.setItem("rewards", JSON.stringify(rewards));
      displayRewards();
      createWheel();
    }
    document.getElementById("winPopupModal").style.display = "none";
  };

  // Initialize
  displayRewards();
  createWheel();

  // Typing animation (optional)
  const message = "Spin the wheel to unlock your weekly win!";
  let index = 0;
  function typeText() {
    const typingTarget = document.getElementById("typing-text");
    if (!typingTarget) return;
    if (index < message.length) {
      typingTarget.textContent += message.charAt(index);
      index++;
      setTimeout(typeText, 50);
    }
  }
  typeText();
};
