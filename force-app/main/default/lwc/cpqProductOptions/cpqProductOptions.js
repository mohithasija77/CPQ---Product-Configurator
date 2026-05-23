import { LightningElement, api, track } from 'lwc';

export default class CpqProductOptions extends LightningElement {

    @api products = [];
    @api isLoading = false;

    @track selections = {}; // { productId: { ...product, quantity } }
    @track showValidationError = false;

    // ---------------------------
    // Normalise incoming products
    // ---------------------------
    get normalisedProducts() {
        return (this.products || []).map(p => {
            return {
                productId   : p.productId || p.Product2Id || p.Id,
                name        : p.name || p.Name,
                productCode : p.productCode || p.ProductCode,
                family      : p.family || p.Family,
                unitPrice   : p.unitPrice || p.UnitPrice || 0
            };
        });
    }

    get hasProducts() {
        return !this.isLoading && this.normalisedProducts.length > 0;
    }

    get productCards() {
        return this.normalisedProducts.map(p => {
            const sel = this.selections[p.productId];
            const isSelected = !!sel;

            return {
                ...p,
                isSelected,
                quantity: sel ? sel.quantity : 1,
                formattedPrice: '$' + (p.unitPrice || 0)
                    .toLocaleString('en-US', { minimumFractionDigits: 0 }),
                cardClass: `product-card${isSelected ? ' selected' : ''}`
            };
        });
    }

    // ---------------------------
    // Select / Deselect product
    // ---------------------------
    handleProductToggle(event) {
        const id = event.currentTarget.dataset.id;

        const product = this.normalisedProducts.find(
            p => p.productId === id
        );

        if (!product) {
            console.error('Product not found for id:', id);
            return;
        }

        const updated = { ...this.selections };

        if (updated[id]) {
            delete updated[id];
        } else {
            updated[id] = {
                productId : product.productId,
                name      : product.name,
                unitPrice : product.unitPrice,
                quantity  : 1
            };
        }

        this.selections = updated;
        this.showValidationError = false;
        this.fireSelectionChanged();
    }

    // ---------------------------
    // Quantity update
    // ---------------------------
    handleQuantityChange(event) {
        event.stopPropagation();

        const id = event.currentTarget.dataset.id;
        const action = event.currentTarget.dataset.action;

        if (!this.selections[id]) return;

        const updated = { ...this.selections };
        const current = updated[id].quantity;

        const newQty =
            action === 'increment'
                ? current + 1
                : Math.max(1, current - 1);

        updated[id] = {
            ...updated[id],
            quantity: newQty
        };

        this.selections = updated;
        this.fireSelectionChanged();
    }

    handleQtyClick(event) {
        event.stopPropagation();
    }

    // ---------------------------
    // Emit selection to parent
    // ---------------------------
    fireSelectionChanged() {
        const selectedProducts = Object.values(this.selections);

        const totalPrice = selectedProducts.reduce(
            (sum, p) => sum + (p.unitPrice * p.quantity),
            0
        );

        this.dispatchEvent(new CustomEvent('selectionchanged', {
            detail: { selectedProducts, totalPrice }
        }));
    }

    // ---------------------------
    // Navigation events
    // ---------------------------
    handleBack() {
        this.dispatchEvent(new CustomEvent('backclicked'));
    }

    handleNext() {
        if (Object.keys(this.selections).length === 0) {
            this.showValidationError = true;
            return;
        }

        this.dispatchEvent(new CustomEvent('nextclicked'));
    }
}