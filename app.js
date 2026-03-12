const API = "http://lmpss3.dev.spsejecna.net/procedure.php";
let drinkData = {};

async function getPeopleList() {
    const res = await fetch(`${API}?cmd=getPeopleList`, { method: 'GET' });
    if (!res.ok) throw new Error(`getPeopleList HTTP ${res.status}`);
    return res.json();
}

async function getTypesList() {
    const res = await fetch(`${API}?cmd=getTypesList`, { method: 'GET' });
    if (!res.ok) throw new Error(`getTypesList HTTP ${res.status}`);
    return res.json();
}

function fillSelect(select, data) {
    Object.values(data).forEach(item => {
        const val = item.ID || item.id || item;
        const text = item.name || item;
        
        const option = document.createElement("option");
        option.value = val;
        option.textContent = text;
        select.appendChild(option);
    });
}

function renderDrinkCounters(container, types) {
    container.innerHTML = "";
    
    Object.values(types).forEach(type => {
        const typeName = type.typ || type.name || type;
        drinkData[typeName] = 0;

        const div = document.createElement("div");
        div.className = "drink-item";
        div.innerHTML = `
            <div class="drink-name">${typeName}</div>
            <div class="counter">
                <button type="button" class="minus">−</button>
                <span class="value">0</span>
                <button type="button" class="plus">+</button>
            </div>
        `;

        const valSpan = div.querySelector(".value");
        div.querySelector(".minus").addEventListener("click", () => updateCounter(typeName, -1, valSpan));
        div.querySelector(".plus").addEventListener("click", () => updateCounter(typeName, 1, valSpan));

        container.appendChild(div);
    });
}

function updateCounter(type, change, element) {
    let newVal = drinkData[type] + change;
    if (newVal < 0) newVal = 0;
    drinkData[type] = newVal;
    element.textContent = newVal;
}

function saveUser(userId) {
    localStorage.setItem('lastUserId', userId);
    document.cookie = `lastUserId=${userId};max-age=2592000;path=/`; 
}

function restoreUser(select) {
    let userId = localStorage.getItem('lastUserId');
    if (!userId) {
        const match = document.cookie.match(/(?:^|; )lastUserId=([^;]*)/);
        userId = match ? decodeURIComponent(match[1]) : null;
    }
    if (userId && Array.from(select.options).some(opt => opt.value === userId)) {
        select.value = userId;
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const userSelect = document.getElementById("userSelect");
    const drinkListContainer = document.getElementById("drinkList"); 
    const saveBtn = document.getElementById("saveBtn");
    const message = document.getElementById("statusMessage");

    try {
        const [people, types] = await Promise.all([getPeopleList(), getTypesList()]);
        
        fillSelect(userSelect, people);
        renderDrinkCounters(drinkListContainer, types);
        restoreUser(userSelect);

    } catch(err) {
        console.error("Detail chyby s API:", err);
        if(message) {
            message.textContent = "Nepodařilo se načíst data. (Viz konzole)";
            message.style.color = "red";
        }
        return;
    }

    userSelect.addEventListener("change", (e) => saveUser(e.target.value));

    if(saveBtn) {
        saveBtn.addEventListener("click", async (e) => {
            e.preventDefault();
            saveBtn.disabled = true;
            message.textContent = "Odesílám...";
            message.style.color = "black";

            const payload = {
                user: userSelect.value,
                drinks: Object.keys(drinkData).map(type => ({
                    type: type,
                    value: drinkData[type]
                }))
            };

            try {
                const res = await fetch(`${API}?cmd=saveDrinks`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                
                message.textContent = "Záznam úspěšně uložen!";
                message.style.color = "green";

                Object.keys(drinkData).forEach(k => drinkData[k] = 0);
                document.querySelectorAll(".counter .value").forEach(el => el.textContent = "0");

            } catch(err) {
                console.error("Chyba při odesílání POST:", err);
                message.textContent = "Chyba při odesílání dat.";
                message.style.color = "red";
            } finally {
                saveBtn.disabled = false;
            }
        });
    }
});