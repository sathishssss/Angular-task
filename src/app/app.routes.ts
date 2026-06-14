import { Routes } from '@angular/router';
import { Component1Component } from './component1/component1.component';

export const routes: Routes = [
  { path: '', component: Component1Component },
  { path: 'component1', component: Component1Component }
];
