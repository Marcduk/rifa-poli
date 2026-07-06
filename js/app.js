const database = firebase.database();
const ticketsRef = database.ref('tickets');

// Definimos el rango inicial y final de la numeración
const START_TICKET = 501;
const END_TICKET = 1000;
const TOTAL_TICKETS = (END_TICKET - START_TICKET) + 1; // 500 tickets en total

let selectedTicket = null;

function initializeTickets() {
    ticketsRef.once('value').then(snapshot => {
        if (!snapshot.exists()) {
            const tickets = {};
            // El bucle ahora corre desde 501 hasta 1000
            for (let i = START_TICKET; i <= END_TICKET; i++) {
                tickets[i] = {
                    number: i,
                    status: 'available',
                    nombre: null,
                    telefono: null,
                    timestamp: null
                };
            }
            ticketsRef.set(tickets);
        }
    });
}

function renderTickets(tickets) {
    const grid = document.getElementById('ticket-grid');
    grid.innerHTML = '';
    let soldCount = 0;
    
    // El bucle ahora busca los tickets en el rango 501 - 1000
    for (let i = START_TICKET; i <= END_TICKET; i++) {
        const ticket = tickets[i] || { status: 'available' };
        const div = document.createElement('div');
        div.className = `ticket ${ticket.status}`;
        div.textContent = String(i).padStart(3, '0'); // Cambiado a 3 para soportar números de 3 dígitos
        div.dataset.number = i;
        
        if (ticket.status === 'sold') {
            soldCount++;
            div.title = `Vendido - ${ticket.nombre}`;
        } else {
            div.onclick = () => selectTicket(i);
        }
        grid.appendChild(div);
    }
    
    document.getElementById('sold-tickets').textContent = soldCount;
    document.getElementById('available-tickets').textContent = TOTAL_TICKETS - soldCount;
}

function selectTicket(number) {
    document.querySelectorAll('.ticket.selected').forEach(t => {
        if (!t.classList.contains('sold')) t.classList.remove('selected');
    });
    
    selectedTicket = number;
    const ticketEl = document.querySelector(`[data-number="${number}"]`);
    if (ticketEl) ticketEl.classList.add('selected');
    
    // Cambiado a 3 para mostrar correctamente el formato en los modales
    document.getElementById('selected-number').textContent = String(number).padStart(3, '0');
    document.getElementById('payment-number').textContent = String(number).padStart(3, '0');
    document.getElementById('purchase-modal').style.display = 'block';
    document.getElementById('purchase-form').reset();
}

document.querySelector('.close').onclick = () => {
    document.getElementById('purchase-modal').style.display = 'none';
    document.querySelectorAll('.ticket.selected').forEach(t => {
        if (!t.classList.contains('sold')) t.classList.remove('selected');
    });
};

document.getElementById('purchase-form').onsubmit = async (e) => {
    e.preventDefault();
    if (!selectedTicket) return;
    
    const nombre = document.getElementById('nombre').value.trim();
    const telefono = document.getElementById('telefono').value.trim();
    
    const ticketRef = ticketsRef.child(selectedTicket);
    
    await ticketRef.transaction((ticket) => {
        if (ticket === null || ticket.status === 'sold') return;
        return {
            ...ticket,
            status: 'sold',
            nombre: nombre,
            telefono: telefono,
            timestamp: Date.now()
        };
    }, (error, committed) => {
        if (error || !committed) {
            showError();
        } else {
            showSuccess(selectedTicket);
            document.getElementById('purchase-modal').style.display = 'none';
        }
    });
};

function showSuccess(number) {
    document.getElementById('success-number').textContent = String(number).padStart(3, '0');
    document.getElementById('success-modal').style.display = 'block';
}

function closeSuccessModal() {
    document.getElementById('success-modal').style.display = 'none';
}

function showError() {
    document.getElementById('error-modal').style.display = 'block';
    document.getElementById('purchase-modal').style.display = 'none';
}

function closeErrorModal() {
    document.getElementById('error-modal').style.display = 'none';
}

window.onclick = (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
        if (e.target.id === 'purchase-modal') {
            document.querySelectorAll('.ticket.selected').forEach(t => {
                if (!t.classList.contains('sold')) t.classList.remove('selected');
            });
        }
    }
};

ticketsRef.on('value', (snapshot) => {
    renderTickets(snapshot.val() || {});
});

initializeTickets();