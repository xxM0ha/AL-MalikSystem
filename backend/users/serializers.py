from rest_framework import serializers
from django.contrib.auth.models import User
from .models import UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ['phone_number', 'address', 'role', 'is_active']


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(source='userprofile', read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'profile']
        read_only_fields = ['id']


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    password_confirm = serializers.CharField(write_only=True)
    phone_number = serializers.CharField(required=False)
    address = serializers.CharField(required=False)
    role = serializers.ChoiceField(choices=UserProfile._meta.get_field('role').choices, default='operator')

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm', 'first_name', 'last_name', 'phone_number', 'address', 'role']

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError("كلمات المرور غير متطابقة")
        return attrs

    def create(self, validated_data):
        password_confirm = validated_data.pop('password_confirm')
        phone_number = validated_data.pop('phone_number', '')
        address = validated_data.pop('address', '')
        role = validated_data.pop('role', 'operator')
        
        user = User.objects.create_user(**validated_data)
        user.userprofile.phone_number = phone_number
        user.userprofile.address = address
        user.userprofile.role = role
        user.userprofile.save()
        
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField()

