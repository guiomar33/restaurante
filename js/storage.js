/**
 * GastroGest - LocalStorage & Data Manager
 * Handles persistent storage and default state initialization.
 */

const STORAGE_KEYS = {
    CLIENTS: 'gastrogest_clients',
    RESERVATIONS: 'gastrogest_reservations',
    TABLES: 'gastrogest_tables',
    INVENTORY: 'gastrogest_inventory',
    FINANCES: 'gastrogest_finances'
};

// Default menu items for order processing
const DEFAULT_MENU = [
    { id: 'm1', nombre: 'Tacos al Pastor (3 pzas)', precio: 120, categoria: 'Platillos' },
    { id: 'm2', nombre: 'Hamburguesa Premium c/Papas', precio: 180, categoria: 'Platillos' },
    { id: 'm3', nombre: 'Pizza Margherita Grande', precio: 220, categoria: 'Platillos' },
    { id: 'm4', nombre: 'Ensalada César con Pollo', precio: 140, categoria: 'Platillos' },
    { id: 'm5', nombre: 'Corte Rib Eye 350g', precio: 390, categoria: 'Platillos' },
    { id: 'm6', nombre: 'Refresco de Cola 355ml', precio: 35, categoria: 'Bebidas' },
    { id: 'm7', nombre: 'Agua del Día 1L', precio: 45, categoria: 'Bebidas' },
    { id: 'm8', nombre: 'Margarita Clásica', precio: 95, categoria: 'Bebidas' },
    { id: 'm9', nombre: 'Cerveza Artesanal Nacional', precio: 65, categoria: 'Bebidas' },
    { id: 'm10', nombre: 'Pastel de Tres Leches', precio: 85, categoria: 'Postres' },
    { id: 'm11', nombre: 'Flan Napolitano Casero', precio: 70, categoria: 'Postres' }
];

const MOCK_CLIENTS = [
    {
        id: 'c1',
        nombre: 'Alejandro Gómez',
        telefono: '555-0192',
        email: 'alejandro@email.com',
        preferencias: 'Prefiere mesas en terraza. Alérgico a los mariscos.',
        notas: 'Cliente VIP frecuente. Suele venir con su familia los domingos.',
        fechaRegistro: '2026-01-15'
    },
    {
        id: 'c2',
        nombre: 'Mariana Rodríguez',
        telefono: '555-0234',
        email: 'mariana.r@email.com',
        preferencias: 'Vegetariana, prefiere vino tinto de la casa.',
        notas: 'Festeja aniversarios en el restaurante. Excelente propina.',
        fechaRegistro: '2026-02-10'
    },
    {
        id: 'c3',
        nombre: 'Carlos Sánchez',
        telefono: '555-0345',
        email: 'carlos.s@email.com',
        preferencias: 'Mesa cerca de la ventana, ambiente tranquilo.',
        notas: 'Suele venir para almuerzos rápidos de negocios entre semana.',
        fechaRegistro: '2026-03-22'
    }
];

const MOCK_INVENTORY = [
    { id: 'i1', nombre: 'Carne de Res (Rib Eye) kg', cantidad: 15, unidad: 'kg', stockMinimo: 5, precioCosto: 210, categoria: 'Carnes' },
    { id: 'i2', nombre: 'Pechuga de Pollo kg', cantidad: 20, unidad: 'kg', stockMinimo: 6, precioCosto: 85, categoria: 'Carnes' },
    { id: 'i3', nombre: 'Queso Oaxaca kg', cantidad: 3.5, unidad: 'kg', stockMinimo: 5, precioCosto: 140, categoria: 'Lácteos' }, // Low stock!
    { id: 'i4', nombre: 'Harina de Trigo kg', cantidad: 45, unidad: 'kg', stockMinimo: 10, precioCosto: 18, categoria: 'Abarrotes' },
    { id: 'i5', nombre: 'Jitomate kg', cantidad: 18, unidad: 'kg', stockMinimo: 8, precioCosto: 32, categoria: 'Verduras' },
    { id: 'i6', nombre: 'Refresco de Cola 355ml', cantidad: 15, unidad: 'pzas', stockMinimo: 24, precioCosto: 14, categoria: 'Bebidas' }, // Low stock!
    { id: 'i7', nombre: 'Tequila Reposado 750ml', cantidad: 6, unidad: 'botellas', stockMinimo: 2, precioCosto: 320, categoria: 'Bebidas' },
    { id: 'i8', nombre: 'Leche Entera L', cantidad: 12, unidad: 'litros', stockMinimo: 10, precioCosto: 22, categoria: 'Lácteos' }
];

const MOCK_TABLES = [
    { id: 't1', numero: 1, capacidad: 2, estado: 'Libre', ordenActual: null },
    { id: 't2', numero: 2, capacidad: 2, estado: 'Libre', ordenActual: null },
    { id: 't3', numero: 3, capacidad: 4, estado: 'Ocupada', ordenActual: { 
        items: [
            { nombre: 'Tacos al Pastor (3 pzas)', precio: 120, cantidad: 2 },
            { nombre: 'Refresco de Cola 355ml', precio: 35, cantidad: 2 }
        ], 
        total: 310, 
        horaApertura: '15:30' 
    }},
    { id: 't4', numero: 4, capacidad: 4, estado: 'Libre', ordenActual: null },
    { id: 't5', numero: 5, capacidad: 6, estado: 'Reservada', ordenActual: null }, // Linked to Alejandro's reservation
    { id: 't6', numero: 6, capacidad: 6, estado: 'Libre', ordenActual: null },
    { id: 't7', numero: 7, capacidad: 2, estado: 'Libre', ordenActual: null },
    { id: 't8', numero: 8, capacidad: 4, estado: 'Ocupada', ordenActual: { 
        items: [
            { nombre: 'Hamburguesa Premium c/Papas', precio: 180, cantidad: 1 },
            { nombre: 'Margarita Clásica', precio: 95, cantidad: 1 },
            { nombre: 'Flan Napolitano Casero', precio: 70, cantidad: 1 }
        ], 
        total: 345, 
        horaApertura: '16:15' 
    }},
    { id: 't9', numero: 9, capacidad: 8, estado: 'Libre', ordenActual: null },
    { id: 't10', numero: 10, capacidad: 4, estado: 'Libre', ordenActual: null }
];

const MOCK_RESERVATIONS = [
    {
        id: 'r1',
        clienteId: 'c1',
        clienteNombre: 'Alejandro Gómez',
        clienteTelefono: '555-0192',
        mesaId: 't5',
        mesaNumero: 5,
        fecha: '2026-05-21', // Matches today's date in local system metadata (May 21, 2026)
        hora: '20:00',
        personas: 4,
        estado: 'Pendiente'
    },
    {
        id: 'r2',
        clienteId: 'c2',
        clienteNombre: 'Mariana Rodríguez',
        clienteTelefono: '555-0234',
        mesaId: 't2',
        mesaNumero: 2,
        fecha: '2026-05-21',
        hora: '14:00',
        personas: 2,
        estado: 'Completada'
    }
];

const MOCK_FINANCES = [
    { id: 'f1', tipo: 'Ingreso', categoria: 'Ventas', monto: 1250, descripcion: 'Cierre Mesa 4 - Consumo Almuerzos', fecha: '2026-05-21T12:30:00' },
    { id: 'f2', tipo: 'Egreso', categoria: 'Insumos', monto: 450, descripcion: 'Compra de verduras frescas en Central de Abasto', fecha: '2026-05-21T09:15:00' },
    { id: 'f3', tipo: 'Ingreso', categoria: 'Ventas', monto: 680, descripcion: 'Cierre Mesa 1 - Comida Ejecutiva', fecha: '2026-05-21T14:45:00' },
    { id: 'f4', tipo: 'Egreso', categoria: 'Servicios', monto: 850, descripcion: 'Pago de cilindro de gas LP extra', fecha: '2026-05-21T11:00:00' }
];

const StorageManager = {
    init() {
        if (!localStorage.getItem(STORAGE_KEYS.CLIENTS)) {
            localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(MOCK_CLIENTS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.INVENTORY)) {
            localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(MOCK_INVENTORY));
        }
        if (!localStorage.getItem(STORAGE_KEYS.TABLES)) {
            localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(MOCK_TABLES));
        }
        if (!localStorage.getItem(STORAGE_KEYS.RESERVATIONS)) {
            localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(MOCK_RESERVATIONS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.FINANCES)) {
            localStorage.setItem(STORAGE_KEYS.FINANCES, JSON.stringify(MOCK_FINANCES));
        }
    },

    // --- CLIENTS CRM ---
    getClients() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.CLIENTS)) || [];
    },
    saveClients(clients) {
        localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
    },
    addClient(client) {
        const clients = this.getClients();
        client.id = 'c_' + Date.now();
        client.fechaRegistro = new Date().toISOString().split('T')[0];
        clients.push(client);
        this.saveClients(clients);
        return client;
    },
    updateClient(updatedClient) {
        let clients = this.getClients();
        clients = clients.map(c => c.id === updatedClient.id ? { ...c, ...updatedClient } : c);
        this.saveClients(clients);
    },
    deleteClient(id) {
        let clients = this.getClients();
        clients = clients.filter(c => c.id !== id);
        this.saveClients(clients);
        // Clean up or update active reservations linked to this client
        let reservations = this.getReservations();
        reservations = reservations.filter(r => r.clienteId !== id);
        this.saveReservations(reservations);
    },

    // --- RESERVATIONS ---
    getReservations() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.RESERVATIONS)) || [];
    },
    saveReservations(reservations) {
        localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
    },
    addReservation(res) {
        const reservations = this.getReservations();
        res.id = 'r_' + Date.now();
        reservations.push(res);
        this.saveReservations(reservations);

        // If reserved for today, update table status to 'Reservada'
        const today = new Date().toISOString().split('T')[0];
        if (res.fecha === today && res.estado === 'Pendiente') {
            this.updateTableStatus(res.mesaId, 'Reservada');
        }
        return res;
    },
    updateReservationStatus(id, estado) {
        const reservations = this.getReservations();
        const res = reservations.find(r => r.id === id);
        if (res) {
            res.estado = estado;
            this.saveReservations(reservations);

            // Table updates depending on state
            if (estado === 'Completada' || estado === 'Cancelada') {
                // Return table to 'Libre' if it was reserved
                const table = this.getTables().find(t => t.id === res.mesaId);
                if (table && table.estado === 'Reservada') {
                    this.updateTableStatus(res.mesaId, 'Libre');
                }
            } else if (estado === 'Asistió') {
                // Occupy the table and create a new order structure
                this.updateTableStatus(res.mesaId, 'Ocupada');
                this.openTableOrder(res.mesaId);
            }
        }
    },
    deleteReservation(id) {
        const reservations = this.getReservations();
        const res = reservations.find(r => r.id === id);
        if (res) {
            const filtered = reservations.filter(r => r.id !== id);
            this.saveReservations(filtered);
            // Restore table to Libre if it was marked reserved
            const table = this.getTables().find(t => t.id === res.mesaId);
            if (table && table.estado === 'Reservada') {
                this.updateTableStatus(res.mesaId, 'Libre');
            }
        }
    },

    // --- TABLES ERP ---
    getTables() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.TABLES)) || [];
    },
    saveTables(tables) {
        localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(tables));
    },
    updateTableStatus(tableId, estado) {
        const tables = this.getTables();
        const table = tables.find(t => t.id === tableId);
        if (table) {
            table.estado = estado;
            if (estado === 'Libre') {
                table.ordenActual = null;
            }
            this.saveTables(tables);
        }
    },
    openTableOrder(tableId) {
        const tables = this.getTables();
        const table = tables.find(t => t.id === tableId);
        if (table) {
            table.estado = 'Ocupada';
            const now = new Date();
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            table.ordenActual = {
                items: [],
                total: 0,
                horaApertura: `${hours}:${minutes}`
            };
            this.saveTables(tables);
        }
    },
    updateTableOrderItems(tableId, items) {
        const tables = this.getTables();
        const table = tables.find(t => t.id === tableId);
        if (table && table.ordenActual) {
            table.ordenActual.items = items;
            table.ordenActual.total = items.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
            this.saveTables(tables);
        }
    },

    // --- INVENTORY ERP ---
    getInventory() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY)) || [];
    },
    saveInventory(inventory) {
        localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
    },
    addInventoryItem(item) {
        const inventory = this.getInventory();
        item.id = 'i_' + Date.now();
        item.cantidad = parseFloat(item.cantidad) || 0;
        item.stockMinimo = parseFloat(item.stockMinimo) || 0;
        item.precioCosto = parseFloat(item.precioCosto) || 0;
        inventory.push(item);
        this.saveInventory(inventory);
        return item;
    },
    updateInventoryItem(updatedItem) {
        let inventory = this.getInventory();
        updatedItem.cantidad = parseFloat(updatedItem.cantidad) || 0;
        updatedItem.stockMinimo = parseFloat(updatedItem.stockMinimo) || 0;
        updatedItem.precioCosto = parseFloat(updatedItem.precioCosto) || 0;
        inventory = inventory.map(item => item.id === updatedItem.id ? { ...item, ...updatedItem } : item);
        this.saveInventory(inventory);
    },
    deleteInventoryItem(id) {
        let inventory = this.getInventory();
        inventory = inventory.filter(item => item.id !== id);
        this.saveInventory(inventory);
    },
    adjustStock(id, cantidadCambio, esEntrada, motivo) {
        const inventory = this.getInventory();
        const item = inventory.find(i => i.id === id);
        if (item) {
            const val = parseFloat(cantidadCambio);
            if (esEntrada) {
                item.cantidad += val;
            } else {
                item.cantidad = Math.max(0, item.cantidad - val);
            }
            this.saveInventory(inventory);

            // Log finance transaction for inventory purchase if it's an entry costing money
            if (esEntrada && item.precioCosto > 0) {
                const totalCosto = val * item.precioCosto;
                this.addFinanceTransaction({
                    tipo: 'Egreso',
                    categoria: 'Insumos',
                    monto: totalCosto,
                    descripcion: `Adquisición Stock: +${val} ${item.unidad} de ${item.nombre} - Motivo: ${motivo || 'Reabastecimiento'}`
                });
            }
            return true;
        }
        return false;
    },

    // --- FINANCES ERP ---
    getFinances() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.FINANCES)) || [];
    },
    saveFinances(finances) {
        localStorage.setItem(STORAGE_KEYS.FINANCES, JSON.stringify(finances));
    },
    addFinanceTransaction(tx) {
        const finances = this.getFinances();
        tx.id = 'f_' + Date.now();
        tx.monto = parseFloat(tx.monto) || 0;
        tx.fecha = tx.fecha || new Date().toISOString();
        finances.unshift(tx); // Newest first
        this.saveFinances(finances);
        return tx;
    },
    deleteFinanceTransaction(id) {
        let finances = this.getFinances();
        finances = finances.filter(tx => tx.id !== id);
        this.saveFinances(finances);
    },

    // --- MENU ITEMS ---
    getMenu() {
        return DEFAULT_MENU;
    }
};

// Initialize Storage on module load
StorageManager.init();
window.StorageManager = StorageManager;
