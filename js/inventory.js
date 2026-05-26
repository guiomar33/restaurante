/**
 * GastroGest - Inventory Module (ERP)
 * Handles stock logs, categories, alerts, and stock inflows/outflows.
 */

const Inventory = {
    currentFilter: 'Todos',
    searchQuery: '',

    init() {
        this.renderInventory();
        this.setupEventListeners();
    },

    setupEventListeners() {
        // Search Box input
        const searchInput = document.getElementById('search-inventory');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase();
                this.renderInventory();
            });
        }

        // Category Filter Buttons
        const filterContainer = document.getElementById('inventory-filters');
        if (filterContainer) {
            filterContainer.querySelectorAll('.filter-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    filterContainer.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.currentFilter = btn.getAttribute('data-filter');
                    this.renderInventory();
                });
            });
        }
    },

    renderInventory() {
        const tbody = document.querySelector('#inventory-table tbody');
        if (!tbody) return;

        const inventory = StorageManager.getInventory();
        tbody.innerHTML = '';

        // Filter and Search logic
        const filtered = inventory.filter(item => {
            const matchesCategory = this.currentFilter === 'Todos' || item.categoria === this.currentFilter;
            const matchesSearch = item.nombre.toLowerCase().includes(this.searchQuery) ||
                                  item.categoria.toLowerCase().includes(this.searchQuery);
            return matchesCategory && matchesSearch;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">No se encontraron insumos en el inventario.</td></tr>';
            return;
        }

        filtered.forEach(item => {
            const isLowStock = item.cantidad <= item.stockMinimo;
            const statusBadge = isLowStock 
                ? '<span class="badge badge-danger">Reabastecer</span>' 
                : '<span class="badge badge-success">Suficiente</span>';

            const warningMsg = isLowStock 
                ? `<div class="stock-warning-indicator">
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01"/></svg>
                    Stock Bajo
                   </div>`
                : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <strong style="color: #fff;">${item.nombre}</strong>
                    ${warningMsg}
                </td>
                <td><span class="badge badge-info">${item.categoria}</span></td>
                <td style="font-weight: 600;">${item.cantidad} ${item.unidad}</td>
                <td style="color: var(--text-secondary);">${item.stockMinimo} ${item.unidad}</td>
                <td>$${item.precioCosto.toFixed(2)}</td>
                <td>${statusBadge}</td>
                <td>
                    <div class="actions-cell">
                        <button class="btn-icon" title="Ajustar Stock" onclick="Inventory.openStockModal('${item.id}')">
                            <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        </button>
                        <button class="btn-icon edit" title="Editar Producto" onclick="Inventory.openEditProductModal('${item.id}')">
                            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="btn-icon delete" title="Eliminar Producto" onclick="Inventory.deleteProduct('${item.id}')">
                            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    // --- PRODUCT FORM MODAL ---
    openNewProductModal() {
        document.getElementById('form-product').reset();
        document.getElementById('product-id-field').value = '';
        document.getElementById('modal-product-title').textContent = 'Agregar Producto a Inventario';
        document.getElementById('btn-save-product').textContent = 'Guardar Producto';
        document.getElementById('modal-product').classList.add('active');
    },

    openEditProductModal(id) {
        const item = StorageManager.getInventory().find(i => i.id === id);
        if (!item) return;

        document.getElementById('product-id-field').value = item.id;
        document.getElementById('product-name').value = item.nombre;
        document.getElementById('product-category').value = item.categoria;
        document.getElementById('product-unit').value = item.unidad;
        document.getElementById('product-qty').value = item.cantidad;
        document.getElementById('product-min').value = item.stockMinimo;
        document.getElementById('product-cost').value = item.precioCosto;

        document.getElementById('modal-product-title').textContent = 'Editar Producto de Inventario';
        document.getElementById('btn-save-product').textContent = 'Actualizar Producto';
        document.getElementById('modal-product').classList.add('active');
    },

    closeProductModal() {
        document.getElementById('modal-product').classList.remove('active');
    },

    saveProductForm(event) {
        event.preventDefault();
        const id = document.getElementById('product-id-field').value;
        const itemData = {
            nombre: document.getElementById('product-name').value.trim(),
            categoria: document.getElementById('product-category').value,
            unidad: document.getElementById('product-unit').value.trim(),
            cantidad: document.getElementById('product-qty').value,
            stockMinimo: document.getElementById('product-min').value,
            precioCosto: document.getElementById('product-cost').value
        };

        if (id) {
            // Edit mode
            itemData.id = id;
            StorageManager.updateInventoryItem(itemData);
        } else {
            // Create mode
            StorageManager.addInventoryItem(itemData);
        }

        this.closeProductModal();
        this.refreshAll();
    },

    deleteProduct(id) {
        if (confirm('¿Está seguro de que desea eliminar este producto del inventario?')) {
            StorageManager.deleteInventoryItem(id);
            this.refreshAll();
        }
    },

    // --- QUICK STOCK ADJUSTMENT MODAL ---
    openStockModal(id) {
        const item = StorageManager.getInventory().find(i => i.id === id);
        if (!item) return;

        document.getElementById('form-stock-adjust').reset();
        document.getElementById('stock-adjust-id-field').value = item.id;
        document.getElementById('stock-adjust-label').innerHTML = `Ajustando stock para: <strong style="color: var(--primary-hover);">${item.nombre}</strong> (Actual: ${item.cantidad} ${item.unidad})`;
        document.getElementById('modal-stock-adjust').classList.add('active');
    },

    closeStockModal() {
        document.getElementById('modal-stock-adjust').classList.remove('active');
    },

    saveStockAdjustment(event) {
        event.preventDefault();
        const id = document.getElementById('stock-adjust-id-field').value;
        const type = document.getElementById('stock-adjust-type').value;
        const qty = parseFloat(document.getElementById('stock-adjust-qty').value);
        const reason = document.getElementById('stock-adjust-reason').value.trim();

        if (id && qty > 0) {
            const esEntrada = type === 'entrada';
            StorageManager.adjustStock(id, qty, esEntrada, reason);
            
            this.closeStockModal();
            this.refreshAll();
        }
    },

    refreshAll() {
        this.renderInventory();
        if (window.App) {
            App.updateDashboardKPIs();
            App.renderDashboardStockAlerts();
        }
        if (window.Finances) Finances.renderFinances();
        if (window.Tables) Tables.renderTablesMap();
    }
};

window.Inventory = Inventory;
