import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'poultry_slaughterhouse.settings')
django.setup()

from django.contrib.auth.models import User
from users.models import UserProfile

try:
    user = User.objects.get(username='admin')
    
    # Create UserProfile if it doesn't exist
    try:
        profile = user.userprofile
    except User.userprofile.RelatedObjectDoesNotExist:
        profile = UserProfile.objects.create(user=user)
    
    user.set_password('22445')
    user.save()
    print('Password set successfully for admin user')
except User.DoesNotExist:
    print('Admin user does not exist')
except Exception as e:
    print(f'Error: {e}')
