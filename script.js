// script.js — Potato Post Interactive Order Logic + Google Sheets Logging

const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/AKfycbzK8uVY7l3mM_PQtZVU6rxltdW5bE75DWo1A_ayVj19jwhWacO_Yx8tvQFBKFt3fbKt/exec";

const spudJokes = [
    { category: "Office Prank", text: "This meeting definitely could have been a potato." },
    { category: "Mild Affection", text: "You're a pretty great spud. Don't let anyone mash your vibes." },
    { category: "Absurdity", text: "I saw a ghost in your pantry. Thought you should know." },
    { category: "Birthday", text: "Happy Birthday! I didn't know what to get you, so here is a root vegetable." },
    { category: "Apology", text: "I'm sorry for what I said when I was hangry. Please accept this peace tuber." },
    { category: "Motivation", text: "Even a humble potato can become French fries. Believe in yourself!" },
    { category: "Mystery", text: "You have been chosen by the Council of Spuds. Guard this with your life." }
];

let lastJokeIndex = -1;

// Helper: Load existing orders from browser localStorage
function getSavedOrders() {
    const raw = localStorage.getItem("potatoPostOrders");
    return raw ? JSON.parse(raw) : [];
}

// Helper: Save a new order object into localStorage
function saveOrderToStorage(orderObj) {
    const orders = getSavedOrders();
    orders.push(orderObj);
    localStorage.setItem("potatoPostOrders", JSON.stringify(orders));
    return orders.length;
}

// Helper: Convert all saved orders into clean plain text and trigger a .txt download
function downloadOrdersAsText() {
    const orders = getSavedOrders();
    if (orders.length === 0) {
        alert("No spud orders saved yet!");
        return;
    }

    let textContent = "=========================================\n";
    textContent += "      POTATO POST — OFFICIAL ORDER LOG   \n";
    textContent += "=========================================\n\n";

    orders.forEach(function (order, index) {
        textContent += `ORDER #${index + 1} (${order.orderId})\n`;
        textContent += `Date:       ${order.timestamp}\n`;
        textContent += `Potato:     ${order.potato}\n`;
        textContent += `Upgrades:   ${order.upgrades}\n`;
        textContent += `Message:    "${order.message}"\n`;
        textContent += `Recipient:  ${order.recipient}\n`;
        textContent += `Address:    ${order.address}\n`;
        textContent += `Email:      ${order.email}\n`;
        textContent += `Anonymous:  ${order.anonymous ? "Yes" : "No"}\n`;
        textContent += `Total Paid: $${order.total}\n`;
        textContent += "-----------------------------------------\n\n";
    });

    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "potato-post-orders.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("potatoOrderForm");
    const totalPriceDisplay = document.getElementById("totalPrice");
    const messageInput = document.getElementById("spudMessage");
    const charCountDisplay = document.getElementById("charCount");
    const charCounterWrapper = document.querySelector(".char-counter");
    const jokeBtn = document.getElementById("jokeBtn");
    const jokeCategoryTag = document.getElementById("jokeCategoryTag");
    const confirmationCard = document.getElementById("orderConfirmation");
    const resetOrderBtn = document.getElementById("resetOrderBtn");
    const downloadLogBtn = document.getElementById("downloadLogBtn");
    const savedOrderCount = document.getElementById("savedOrderCount");

    // 1. LIVE PRICE CALCULATOR
    function updateTotalPrice() {
        let total = 0;
        const selectedPotato = document.querySelector('input[name="potato_type"]:checked');
        if (selectedPotato) {
            total += parseFloat(selectedPotato.value);
        }

        const upgrades = document.querySelectorAll('.upgrade-list input[type="checkbox"]:checked');
        upgrades.forEach(function (upgrade) {
            total += parseFloat(upgrade.value);
        });

        totalPriceDisplay.textContent = total.toFixed(2);
    }

    const priceInputs = document.querySelectorAll('input[name="potato_type"], .upgrade-list input[type="checkbox"]');
    priceInputs.forEach(function (input) {
        input.addEventListener("change", updateTotalPrice);
    });

    // 2. LIVE CHARACTER COUNTER
    function updateCharacterCount() {
        const currentLength = messageInput.value.length;
        charCountDisplay.textContent = currentLength;

        if (currentLength >= 85) {
            charCounterWrapper.classList.add("near-limit");
        } else {
            charCounterWrapper.classList.remove("near-limit");
        }
    }

    messageInput.addEventListener("input", function () {
        jokeCategoryTag.textContent = "Custom Note";
        updateCharacterCount();
    });

    // 3. PRE-WRITTEN JOKE GENERATOR
    jokeBtn.addEventListener("click", function () {
        let randomIndex;
        do {
            randomIndex = Math.floor(Math.random() * spudJokes.length);
        } while (randomIndex === lastJokeIndex && spudJokes.length > 1);

        lastJokeIndex = randomIndex;
        const chosenJoke = spudJokes[randomIndex];

        messageInput.value = chosenJoke.text;
        jokeCategoryTag.textContent = "Joke: " + chosenJoke.category;
        updateCharacterCount();
    });

    // 4. FORM SUBMISSION -> GOOGLE SHEETS + LOCAL BACKUP + RECEIPT
    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const submitBtn = document.getElementById("submitButton");
        const originalBtnText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.textContent = "Launching Spud... 🚀";

        const selectedPotato = document.querySelector('input[name="potato_type"]:checked');
        const potatoName = selectedPotato ? selectedPotato.getAttribute("data-name") : "Classic Russet";

        const checkedUpgrades = Array.from(
            document.querySelectorAll('.upgrade-list input[type="checkbox"]:checked')
        ).map(function (cb) {
            return cb.getAttribute("data-label");
        });

        const upgradesText = checkedUpgrades.length > 0 ? checkedUpgrades.join(", ") : "None (Pure Potato)";
        const recipientName = document.getElementById("recipientName").value.trim();
        const senderEmail = document.getElementById("senderEmail").value.trim();
        const shippingAddress = document.getElementById("shippingAddress").value.trim();
        const isAnonymous = document.getElementById("stayAnonymous").checked;
        const orderId = "SPUD-" + Math.floor(100000 + Math.random() * 900000);

        const newOrder = {
            orderId: orderId,
            timestamp: new Date().toLocaleString(),
            potato: potatoName,
            upgrades: upgradesText,
            message: messageInput.value.trim(),
            recipient: recipientName,
            address: shippingAddress,
            email: senderEmail,
            anonymous: isAnonymous,
            total: totalPriceDisplay.textContent
        };

        // Send order row to your Google Sheet
        try {
            await fetch(GOOGLE_SHEET_URL, {
                method: "POST",
                mode: "no-cors",
                headers: {
                    "Content-Type": "text/plain;charset=utf-8"
                },
                body: JSON.stringify(newOrder)
            });
        } catch (error) {
            console.error("Failed to log order to Google Sheet:", error);
        }

        // Save backup in browser storage and update counter
        const totalSaved = saveOrderToStorage(newOrder);
        if (savedOrderCount) {
            savedOrderCount.textContent = totalSaved;
        }

        // Populate receipt fields
        if (document.getElementById("receiptOrderId")) {
            document.getElementById("receiptOrderId").textContent = orderId;
        }
        document.getElementById("receiptPotato").textContent = potatoName;
        document.getElementById("receiptUpgrades").textContent = upgradesText;
        document.getElementById("receiptMessage").textContent = newOrder.message;
        document.getElementById("receiptRecipient").textContent = recipientName + " (" + shippingAddress + ")";
        document.getElementById("receiptTotal").textContent = newOrder.total;

        // Restore button & display confirmation receipt
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;

        form.classList.add("hidden");
        confirmationCard.classList.remove("hidden");
        confirmationCard.scrollIntoView({ behavior: "smooth" });
    });

    // Download .txt log button (if present on order.html)
    if (downloadLogBtn) {
        downloadLogBtn.addEventListener("click", downloadOrdersAsText);
    }

    // Reset button to send another potato
    resetOrderBtn.addEventListener("click", function () {
        form.reset();
        jokeCategoryTag.textContent = "Custom Note";
        updateCharacterCount();
        updateTotalPrice();
        confirmationCard.classList.add("hidden");
        form.classList.remove("hidden");
    });

    // 5. AUTO-FILL PRESETS FROM HOMEPAGE HALL OF FAME (IF APPLICABLE)
    const urlParams = new URLSearchParams(window.location.search);
    const preset = urlParams.get("preset");

    if (preset === "birthday") {
        const yukon = document.querySelector('input[data-name="Jumbo Yukon Gold"]');
        const hat = document.getElementById("hatUpgrade");
        if (yukon) yukon.checked = true;
        if (hat) hat.checked = true;
        messageInput.value = "You're a pretty great spud. Happy Birthday!";
        jokeCategoryTag.textContent = "Preset: Birthday Classic";
    } else if (preset === "office") {
        const russet = document.querySelector('input[data-name="Classic Russet"]');
        const anon = document.getElementById("stayAnonymous");
        if (russet) russet.checked = true;
        if (anon) anon.checked = true;
        messageInput.value = "This meeting could have been a potato.";
        jokeCategoryTag.textContent = "Preset: Office Legend";
    } else if (preset === "peace") {
        const russet = document.querySelector('input[data-name="Classic Russet"]');
        const eyes = document.getElementById("eyesUpgrade");
        if (russet) russet.checked = true;
        if (eyes) eyes.checked = true;
        messageInput.value = "I'm sorry I ate your leftovers. Peace tuber?";
        jokeCategoryTag.textContent = "Preset: Peace Offering";
    }

    // Initialize price & character count on load
    updateTotalPrice();
    updateCharacterCount();
});