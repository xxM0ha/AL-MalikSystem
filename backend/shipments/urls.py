from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'shipments', views.ChickenShipmentViewSet)

urlpatterns = [
    path('', include(router.urls)),
]

