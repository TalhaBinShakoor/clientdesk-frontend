import { Routes } from '@angular/router';

import { ClientsPage } from './clients/clients-page';
import { DashboardPage } from './dashboard/dashboard-page';
import { ProjectTasksPage } from './project-tasks/project-tasks-page';
import { QuotesPage } from './quotes/quotes-page';
import { WorkRequestsPage } from './work-requests/work-requests-page';

export const routes: Routes = [
  {
    path: '',
    component: DashboardPage,
    title: 'Dashboard | ClientDesk',
  },
  {
    path: 'clients',
    component: ClientsPage,
    title: 'Clients | ClientDesk',
  },
  {
    path: 'requests',
    component: WorkRequestsPage,
    title: 'Requests | ClientDesk',
  },
  {
    path: 'tasks',
    component: ProjectTasksPage,
    title: 'Tasks | ClientDesk',
  },
  {
    path: 'quotes',
    component: QuotesPage,
    title: 'Quotes | ClientDesk',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
