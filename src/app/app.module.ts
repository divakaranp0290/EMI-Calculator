import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { AppRoutingModule } from './app-routing.module';

import { AppComponent } from './app.component';
import { EmiComponent } from './emi/emi.component';
import { AboutUsComponent } from './pages/about-us/about-us.component';
import { PrivacyPolicyComponent } from './pages/privacy-policy/privacy-policy.component';
import { TermsComponent } from './pages/terms/terms.component';
import { ContactComponent } from './pages/contact/contact.component';

// ✅ Import NgChartsModule
import { NgChartsModule } from 'ng2-charts';
import { AdsPlaceholderComponent } from './shared/ads-placehoder/ads-placeholder.component';

@NgModule({
  declarations: [
    AppComponent,
    EmiComponent,
    AboutUsComponent,
    PrivacyPolicyComponent,
    TermsComponent,
    ContactComponent,
    AdsPlaceholderComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    AppRoutingModule,
    NgChartsModule  // ✅ add here
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}
