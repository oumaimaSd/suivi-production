const API = "http://192.168.1.193:3000";


async function ajouterTache() {
    const nDocument = document.getElementById('nDocument').value.trim();

    const selectOuvriers = document.getElementById('nomOperateur');
    const nomOperateur = Array.from(selectOuvriers.selectedOptions).map(o => o.value);
    if (nomOperateur.length === 0) {
        alert("Veuillez sélectionner au moins un ouvrier !");
        return;
    }

    const nbreOperateurs = parseInt(document.getElementById('nbreOperateurs').value);
    const operation = document.getElementById('operation').value;
    const numMachine = document.getElementById('numMachine').value;

    if (!nDocument || !nbreOperateurs || !operation || !numMachine) {
        alert("Veuillez remplir tous les champs !");
        return;
    }

    try {
        const res = await fetch(`${API}/tache/debut`, {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ 
                nDocument, 
                nomOperateur: JSON.stringify(nomOperateur), 
                nbreOperateurs, 
                operation, 
                numMachine 
            })
        });

        if (!res.ok) throw new Error('Erreur serveur');
        const data = await res.json();
        console.log('✅ Tâche ajoutée', data);

        viderFormulaire();
        afficherEnCours();
    } catch (err) {
        alert("❌ Erreur lors de l’ajout : " + err.message);
    }
}


function viderFormulaire() {
    document.getElementById('nDocument').value='';
    document.getElementById('nomOperateur').selectedIndex = -1;
    document.getElementById('nbreOperateurs').value='';
    document.getElementById('operation').value='';
    document.getElementById('numMachine').value='';
}




async function chargerOuvriers() {
    const res = await fetch(`${API}/ouvriers`);
    const ouvriers = await res.json();
    const select = document.getElementById('nomOperateur');

    
    select.innerHTML = '';

    ouvriers.forEach(o => {
        const opt = document.createElement('option');
        opt.value = o.nom;
        opt.textContent = o.nom;
        select.appendChild(opt);
    });

    
    new Choices(select, {
        removeItemButton: true, 
        placeholderValue: '--Choisir Ouvrier--',
        searchEnabled: true
    });
}

chargerOuvriers();










async function afficherEnCours() {
    const res = await fetch(`${API}/enCours`);
    const data = await res.json();
    const tbody = document.querySelector('#tableEnCours tbody');
    tbody.innerHTML = '';

    data.forEach(t => {
        const tr = document.createElement('tr');
        const statusColor = t.status === 'PAUSE' ? 'red' : 'green';
        let ouvriersList = [];
        try {
            ouvriersList = JSON.parse(t.nomOperateur);
        } catch {
            ouvriersList = [t.nomOperateur];
        }

        tr.innerHTML = `
            <td>${t.nDocument}</td>
            <td>${ouvriersList.join(', ')}</td>
            <td>${t.nbreOperateurs}</td>
            <td>${t.operation}</td>
            <td>${t.numMachine}</td>
            <td>${new Date(t.dateDebut).toLocaleString()}</td>
            <td>
                ${t.status === 'PAUSE' ?
                    `<button style="background:orange" onclick="reprendreTache(${t.id})">Reprendre</button>` :
                    `<button style="background:red" onclick="pauseTache(${t.id})">Pause</button>`}
            </td>
              <td>${t.causePause && t.causePause.trim() !== "" ? t.causePause : '-'}</td>

            <td><button style="background:gray" onclick="finTache(${t.id})">Fin</button></td>
            <td style="color:${statusColor}; font-weight:bold">${t.status}</td>
        `;
        tbody.appendChild(tr);
    });
}


async function pauseTache(id) {
    const cause = prompt("Cause de pause (obligatoire) :");
    if (!cause) return alert("Cause obligatoire !");
    await fetch(`${API}/tache/pause`, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({id, cause})
    });
    afficherEnCours();
}

async function reprendreTache(id) {
    await fetch(`${API}/tache/reprendre`, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({id})
    });
    afficherEnCours();
}


async function finTache(id) {
    const confirmFin = confirm("Confirmer la fin de cette tâche ?");
    if (!confirmFin) return;
    const res = await fetch(`${API}/enCours`);
    const data = await res.json();
    const t = data.find(x => x.id === id);
    await fetch(`${API}/tache/fin`, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
            id, 
            nbreOperateurs: t.nbreOperateurs, 
            dateDebut: t.dateDebut, 
            dureePause: t.dureePause,
            numMachine: t.numMachine
        })
    });
    afficherEnCours();
}


function filterEnCours(){
    const term = document.getElementById('searchEnCours').value.toLowerCase();
    document.querySelectorAll('#tableEnCours tbody tr').forEach(row=>{
        const txt = row.innerText.toLowerCase();
        row.style.display = txt.includes(term) ? '' : 'none';
    });
}


afficherEnCours();
