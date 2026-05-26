/**
 * GastroGest - Tables & Orders Module (ERP)
 * Handles table map visualization, orders, billing, and inventory linkage.
 */

const Tables = {
    selectedTableId: null,

    init() {
        this.renderTablesMap();
    },

    renderTablesMap() {
        const grid = document.getElementById('tables-grid');
        if (!grid) return;

        const tables = StorageManager.getTables();
        grid.innerHTML = '';

        tables.forEach(table => {
            const card = document.createElement('div');
            card.className = `table-card state-${table.estado.toLowerCase()}`;
            card.onclick = () => this.openOrderSidebar(table.id);

            let amountLabel = '';
            if (table.estado === 'Ocupada' && table.ordenActual) {
                amountLabel = `<div class="table-amount">$${table.ordenActual.total.toFixed(2)}</div>`;
            } else if (table.estado === 'Reservada') {
                amountLabel = `<div class="table-amount" style="color: var(--warning); font-size: 12px; font-weight: 500;">Reservada Hoy</div>`;
            } else {
                amountLabel = `<div class="table-amount" style="color: var(--success); font-size: 12px; font-weight: 500;">Disponible</div>`;
            }

            card.innerHTML = `
                <div class="table-status-badge">${table.estado}</div>
                <div>
                    <div class="table-num">Mesa ${table.numero}</div>
                    <div class="table-capacity">Capacidad: ${table.capacidad} pers.</div>
                </div>
                ${amountLabel}
            `;
            grid.appendChild(card);
        });
    },

    openOrderSidebar(tableId) {
        this.selectedTableId = tableId;
        const tables = StorageManager.getTables();
        const table = tables.find(t => t.id === tableId);
        if (!table) return;

        // Show sidebar elements
        document.getElementById('order-backdrop').classList.add('active');
        document.getElementById('order-sidebar').classList.add('active');

        // Headers
        document.getElementById('order-title').textContent = `Mesa ${table.numero}`;
        document.getElementById('order-subtitle').textContent = `Capacidad recomendada: ${table.capacidad} personas`;

        // Render actions based on status
        this.renderStateActions(table);
        
        // Render order details if occupied
        this.renderOrderContent(table);
    },

    closeOrderSidebar() {
        document.getElementById('order-backdrop').classList.remove('active');
        document.getElementById('order-sidebar').classList.remove('active');
        this.selectedTableId = null;
    },

    renderStateActions(table) {
        const btnContainer = document.getElementById('order-state-buttons');
        btnContainer.innerHTML = '';

        if (table.estado === 'Libre') {
            const btnOpen = document.createElement('button');
            btnOpen.className = 'btn btn-primary';
            btnOpen.style.width = '100%';
            btnOpen.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg> Abrir Comanda';
            btnOpen.onclick = () => this.handleOpenOrder(table.id);
            btnContainer.appendChild(btnOpen);
        } 
        else if (table.estado === 'Reservada') {
            const btnCheckin = document.createElement('button');
            btnCheckin.className = 'btn btn-success';
            btnCheckin.style.flexGrow = '1';
            btnCheckin.textContent = 'Check-In (Ocupar)';
            btnCheckin.onclick = () => this.handleReservationCheckIn(table.id);

            const btnFree = document.createElement('button');
            btnFree.className = 'btn btn-secondary';
            btnFree.textContent = 'Liberar';
            btnFree.onclick = () => this.handleFreeTable(table.id);

            btnContainer.appendChild(btnCheckin);
            btnContainer.appendChild(btnFree);
        } 
        else if (table.estado === 'Ocupada') {
            const btnFree = document.createElement('button');
            btnFree.className = 'btn btn-danger';
            btnFree.style.width = '100%';
            btnFree.textContent = 'Cancelar Cuenta y Liberar Mesa';
            btnFree.onclick = () => {
                if (confirm('¿Está seguro de que desea cancelar la comanda activa y liberar la mesa? Se perderán los consumos.')) {
                    this.handleFreeTable(table.id);
                }
            };
            btnContainer.appendChild(btnFree);
        }
    },

    handleOpenOrder(tableId) {
        StorageManager.openTableOrder(tableId);
        this.refreshAll();
        // Re-open sidebar to update state fields
        this.openOrderSidebar(tableId);
    },

    handleFreeTable(tableId) {
        StorageManager.updateTableStatus(tableId, 'Libre');
        this.refreshAll();
        this.closeOrderSidebar();
    },

    handleReservationCheckIn(tableId) {
        // Find associated pending reservation for today
        const reservations = StorageManager.getReservations();
        const today = new Date().toISOString().split('T')[0];
        const res = reservations.find(r => r.mesaId === tableId && r.fecha === today && r.estado === 'Pendiente');
        
        if (res) {
            StorageManager.updateReservationStatus(res.id, 'Asistió');
        } else {
            // Fallback: just occupy
            StorageManager.openTableOrder(tableId);
        }
        
        this.refreshAll();
        this.openOrderSidebar(tableId);
    },

    renderOrderContent(table) {
        const activeSection = document.getElementById('order-active-section');
        const footerSection = document.getElementById('order-footer-section');
        
        if (table.estado !== 'Ocupada' || !table.ordenActual) {
            activeSection.style.display = 'none';
            footerSection.style.display = 'none';
            return;
        }

        activeSection.style.display = 'flex';
        footerSection.style.display = 'block';

        // Set opening time
        document.getElementById('order-opening-time').textContent = `Apertura: ${table.ordenActual.horaApertura || '00:00'}`;

        // Render current items
        const itemsContainer = document.getElementById('order-items-container');
        itemsContainer.innerHTML = '';

        if (table.ordenActual.items.length === 0) {
            itemsContainer.innerHTML = '<div class="empty-order-msg">La comanda está vacía. Añada platillos desde el menú de abajo.</div>';
        } else {
            table.ordenActual.items.forEach((item, index) => {
                const row = document.createElement('div');
                row.className = 'order-item-row';
                row.innerHTML = `
                    <div class="order-item-info">
                        <div class="order-item-name">${item.nombre}</div>
                        <div class="order-item-price">$${item.precio.toFixed(2)} c/u</div>
                    </div>
                    <div class="order-item-qty-control">
                        <button class="qty-btn" onclick="Tables.adjustOrderItemQty(${index}, -1)">-</button>
                        <span class="qty-val">${item.cantidad}</span>
                        <button class="qty-btn" onclick="Tables.adjustOrderItemQty(${index}, 1)">+</button>
                    </div>
                    <div style="font-weight: 600; min-width: 70px; text-align: right; font-size: 14px;">
                        $${(item.precio * item.cantidad).toFixed(2)}
                    </div>
                `;
                itemsContainer.appendChild(row);
            });
        }

        // Render total
        document.getElementById('order-total-amount').textContent = `$${table.ordenActual.total.toFixed(2)}`;

        // Render Menu list to pick items
        const menuGrid = document.getElementById('order-menu-grid');
        menuGrid.innerHTML = '';
        const menu = StorageManager.getMenu();

        menu.forEach(menuItem => {
            const card = document.createElement('button');
            card.className = 'menu-card-item';
            card.onclick = () => this.addMenuProductToOrder(menuItem);
            card.innerHTML = `
                <div class="item-title">${menuItem.nombre}</div>
                <div class="item-price">$${menuItem.precio.toFixed(2)}</div>
            `;
            menuGrid.appendChild(card);
        });
    },

    addMenuProductToOrder(menuItem) {
        if (!this.selectedTableId) return;
        const tables = StorageManager.getTables();
        const table = tables.find(t => t.id === this.selectedTableId);
        if (!table || !table.ordenActual) return;

        const items = [...table.ordenActual.items];
        const existingItem = items.find(item => item.nombre === menuItem.nombre);

        if (existingItem) {
            existingItem.cantidad += 1;
        } else {
            items.push({
                nombre: menuItem.nombre,
                precio: menuItem.precio,
                cantidad: 1
            });
        }

        StorageManager.updateTableOrderItems(table.id, items);
        
        // Refresh views
        const updatedTable = StorageManager.getTables().find(t => t.id === table.id);
        this.renderOrderContent(updatedTable);
        this.renderTablesMap();
        
        // Update App metrics
        if (window.App) App.updateDashboardKPIs();
    },

    adjustOrderItemQty(index, delta) {
        if (!this.selectedTableId) return;
        const tables = StorageManager.getTables();
        const table = tables.find(t => t.id === this.selectedTableId);
        if (!table || !table.ordenActual) return;

        const items = [...table.ordenActual.items];
        items[index].cantidad += delta;

        if (items[index].cantidad <= 0) {
            items.splice(index, 1);
        }

        StorageManager.updateTableOrderItems(table.id, items);

        // Refresh views
        const updatedTable = StorageManager.getTables().find(t => t.id === table.id);
        this.renderOrderContent(updatedTable);
        this.renderTablesMap();
        
        // Update App metrics
        if (window.App) App.updateDashboardKPIs();
    },

    payAndCloseOrder() {
        if (!this.selectedTableId) return;
        const tables = StorageManager.getTables();
        const table = tables.find(t => t.id === this.selectedTableId);
        if (!table || !table.ordenActual) return;

        const total = table.ordenActual.total;
        if (total <= 0) {
            alert('No se puede cobrar una comanda vacía. Agregue productos o cancele la cuenta.');
            return;
        }

        // 1. Register revenue in finances
        StorageManager.addFinanceTransaction({
            tipo: 'Ingreso',
            categoria: 'Ventas',
            monto: total,
            descripcion: `Venta Mesa ${table.numero} - Cierre de comanda`
        });

        // 2. Link with Inventory:
        // Try to deduct inventory products that match menu names or categories.
        // For instance, let's look for matches where order item name matches an inventory item name.
        const inventory = StorageManager.getInventory();
        table.ordenActual.items.forEach(orderItem => {
            // Find direct match or substring match
            const invMatch = inventory.find(i => 
                i.nombre.toLowerCase().includes(orderItem.nombre.toLowerCase()) || 
                orderItem.nombre.toLowerCase().includes(i.nombre.toLowerCase())
            );
            if (invMatch) {
                // Deduct matching inventory
                StorageManager.adjustStock(invMatch.id, orderItem.cantidad, false, `Venta en Mesa ${table.numero}`);
            }
        });

        // 3. Clear table state
        StorageManager.updateTableStatus(table.id, 'Libre');
        
        // 4. Update UI
        this.refreshAll();
        this.closeOrderSidebar();
        
        alert(`¡Comanda cobrada con éxito!\nTotal: $${total.toFixed(2)}\nMesa ${table.numero} ahora está Libre.`);
    },

    refreshAll() {
        this.renderTablesMap();
        if (window.App) {
            App.updateDashboardKPIs();
            App.renderDashboardReservations();
            App.renderDashboardStockAlerts();
        }
        if (window.Finances) Finances.renderFinances();
        if (window.Inventory) Inventory.renderInventory();
    }
};

window.Tables = Tables;
