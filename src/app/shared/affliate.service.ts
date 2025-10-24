import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AffiliateService {
  getAffiliateLinks(): { name: string; url: string; cta: string }[] {
  return [
    { name: 'Bank A', url: 'https://affiliate.bankA.com/?ref=YOURID', cta: 'Compare Bank A Offers' },
    { name: 'MarketPlace', url: 'https://affiliate.marketplace.com/?ref=YOURID', cta: 'See Marketplace Offers' }
  ];
}
}
