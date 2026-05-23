import { LightningElement, wire, track } from 'lwc';
import getProductFamilies from '@salesforce/apex/CpqProductController.getProductFamilies';

const FAMILY_META = {
    'CRM Suite'            : { icon: 'standard:opportunity',  subtitle: 'Manage your sales pipeline',    color: 'blue'   },
    'Support Package'       : { icon: 'standard:case',          subtitle: 'Keep customers happy 24/7',      color: 'green'  },
    'Storage'               : { icon: 'standard:file',          subtitle: 'Scalable cloud storage options', color: 'purple' },
    'Professional Services' : { icon: 'standard:resource_skill',subtitle: 'Expert-led implementation',      color: 'orange' },
};
const DEFAULT_META = { icon: 'standard:product', subtitle: 'Explore our offerings', color: 'blue' };

export default class CpqCategorySelector extends LightningElement {

    @track selectedFamily = null;
    families    = [];
    isLoading   = true;
    errorMessage = null;

    @wire(getProductFamilies)
    wiredFamilies({ data, error }) {
        this.isLoading = false;
        if (data)        this.families     = data;
        else if (error)  this.errorMessage = error.body?.message || 'Failed to load categories';
    }

    get categoryCards() {
        return this.families.map(family => {
            const meta       = FAMILY_META[family] || DEFAULT_META;
            const isSelected = this.selectedFamily === family;
            return {
                family,
                icon      : meta.icon,
                subtitle  : meta.subtitle,
                color     : meta.color,
                cardClass : `category-card category-card--${meta.color}${isSelected ? ' selected' : ''}`
            };
        });
    }

    get hasCategories() { return !this.isLoading && this.families.length > 0; }
    get hasError()      { return !!this.errorMessage; }

    handleCardClick(event) {
        const family = event.currentTarget.dataset.family;
        this.selectedFamily = family;
        this.dispatchEvent(new CustomEvent('categoryselected', { detail: { family } }));
    }
}