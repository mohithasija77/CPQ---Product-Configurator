import { LightningElement, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getProductsByFamily from '@salesforce/apex/CpqProductController.getProductsByFamily';

export default class CpqConfiguratorApp extends LightningElement {

    @track currentStep       = 1;
    @track selectedCategory  = null;
    @track selectedProducts  = [];
    @track availableProducts = [];
    @track totalPrice        = 0;
    @track quoteId           = null;
    @track isLoadingProducts = false;

    stepLabels = ['Category', 'Products', 'Review', 'Confirm'];

    get isStep1() { return this.currentStep === 1; }
    get isStep2() { return this.currentStep === 2; }
    get isStep3() { return this.currentStep === 3; }
    get isStep4() { return this.currentStep === 4; }

    handleCategorySelected(event) {
        this.selectedCategory  = event.detail.family;
        this.selectedProducts  = [];
        this.isLoadingProducts = true;
        this.currentStep       = 2;
        getProductsByFamily({ family: event.detail.family })
            .then(data  => { this.availableProducts = data;  this.isLoadingProducts = false; })
            .catch(err  => { console.error(err);               this.isLoadingProducts = false; });
    }

    handleSelectionChanged(event) {
        this.selectedProducts = event.detail.selectedProducts;
        this.totalPrice       = event.detail.totalPrice;
    }

    handleNextStep() {
        if (this.currentStep < 4) this.currentStep += 1;
    }

    handlePrevStep() {
        if (this.currentStep > 1) this.currentStep -= 1;
    }

    handleQuoteGenerated(event) {
        this.quoteId     = event.detail.quoteId;
        this.currentStep = 4;
        this.dispatchEvent(new ShowToastEvent({
            title  : 'Quote Created!',
            message: 'Your quote has been generated successfully.',
            variant: 'success'
        }));
    }

    handleQuoteError(event) {
        this.dispatchEvent(new ShowToastEvent({
            title  : 'Error',
            message: event.detail.message,
            variant: 'error'
        }));
    }

    handleReset() {
        this.currentStep       = 1;
        this.selectedCategory  = null;
        this.selectedProducts  = [];
        this.availableProducts = [];
        this.totalPrice        = 0;
        this.quoteId           = null;
    }
}