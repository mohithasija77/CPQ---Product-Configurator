public with sharing class CpqProductController {

    /**
     * Returns distinct Product Family values that have active products.
     * Called via @wire in cpqCategorySelector.
     * cacheable=true allows LWC to cache the result.
     */
    @AuraEnabled(cacheable=true)
    public static List<String> getProductFamilies() {
        try {
            Set<String> families = new Set<String>();
            for (Product2 p : [
                SELECT Family
                FROM Product2
                WHERE IsActive = true
                AND Family != null
                ORDER BY Family ASC
            ]) {
                families.add(p.Family);
            }
            return new List<String>(families);
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    /**
     * Returns active products for a given family, with their price.
     * Called imperatively in cpqConfiguratorApp after category is selected.
     * cacheable=true is safe here — products don't change mid-session.
     */
    @AuraEnabled(cacheable=true)
    public static List<ProductWrapper> getProductsByFamily(String family) {
        try {
            List<ProductWrapper> results = new List<ProductWrapper>();

            for (PricebookEntry pbe : [
                SELECT
                    Product2.Id,
                    Product2.Name,
                    Product2.Description,
                    Product2.ProductCode,
                    Product2.Family,
                    UnitPrice
                FROM PricebookEntry
                WHERE Product2.Family = :family
                AND Product2.IsActive = true
                AND Pricebook2.IsStandard = true
                ORDER BY UnitPrice ASC
            ]) {
                results.add(new ProductWrapper(
                    pbe.Product2.Id,
                    pbe.Product2.Name,
                    pbe.Product2.Description,
                    pbe.Product2.ProductCode,
                    pbe.Product2.Family,
                    pbe.UnitPrice
                ));
            }
            return results;
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    /**
     * Inner wrapper class — serialises cleanly to JSON for LWC.
     * Interviewers love seeing inner wrapper classes; shows Apex maturity.
     */
    public class ProductWrapper {
        @AuraEnabled public String productId;
        @AuraEnabled public String name;
        @AuraEnabled public String description;
        @AuraEnabled public String productCode;
        @AuraEnabled public String family;
        @AuraEnabled public Decimal unitPrice;

        public ProductWrapper(
            String productId, String name, String description,
            String productCode, String family, Decimal unitPrice
        ) {
            this.productId   = productId;
            this.name        = name;
            this.description = description;
            this.productCode = productCode;
            this.family      = family;
            this.unitPrice   = unitPrice;
        }
    }
}