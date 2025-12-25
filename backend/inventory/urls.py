from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import InventoryItemViewSet, InventoryTransactionViewSet, CustomInventoryItemViewSet

router = DefaultRouter()
router.register(r'items', InventoryItemViewSet)
router.register(r'transactions', InventoryTransactionViewSet)
router.register(r'custom-items', CustomInventoryItemViewSet)

urlpatterns = [
    path('', include(router.urls)),
]

