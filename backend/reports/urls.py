from django.urls import path
from . import views

urlpatterns = [
    path('test/', views.test_connection, name='test_connection'),
    path('dashboard/', views.dashboard_summary, name='dashboard_summary'),
    path('recent-activity/', views.recent_activity, name='recent_activity'),
    path('inventory/', views.inventory_report, name='inventory_report'),
    path('sales/', views.sales_report, name='sales_report'),
    path('purchases/', views.purchases_report, name='purchases_report'),
    path('expenses/', views.expenses_report, name='expenses_report'),
    path('financial-summary/', views.financial_summary_report, name='financial_summary_report'),
    path('profit-loss/', views.profit_loss_report, name='profit_loss_report'),
]

