import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { User, Settings, Palette, Building, Save, Eye, EyeOff, Key } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../services/api';

const Profile = () => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  const [appearanceSettings, setAppearanceSettings] = useState({
    fontFamily: 'Segoe UI',
    fontSize: 12,
    primaryColor: '#2563eb',
    theme: 'light'
  });

  const [businessSettings, setBusinessSettings] = useState({
    companyName: '',
    phoneNumber: '',
    address: '',
    email: '',
    website: ''
  });

  const [systemSettings, setSystemSettings] = useState({
    autoBackup: true,
    backupDays: 7,
    notifications: true,
    language: 'ar'
  });

  // Load user profile data
  const { data: userProfile, isLoading: profileLoading } = useQuery(
    'user-profile',
    () => authAPI.profile(),
    {
      onSuccess: (data) => {
        setProfileData(prev => ({
          ...prev,
          username: data.username || '',
          email: data.email || '',
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          phone: data.phone || ''
        }));
      }
    }
  );

  // Load settings data
  const { data: settings, isLoading: settingsLoading } = useQuery(
    'settings',
    () => Promise.resolve({ appearance: appearanceSettings, business: businessSettings, system: systemSettings }),
    {
      onSuccess: (data) => {
        setAppearanceSettings(data.appearance || appearanceSettings);
        setBusinessSettings(data.business || businessSettings);
        setSystemSettings(data.system || systemSettings);
      }
    }
  );

  const updateProfileMutation = useMutation(authAPI.updateProfile, {
    onSuccess: () => {
      toast.success('تم تحديث الملف الشخصي بنجاح');
      queryClient.invalidateQueries('user-profile');
    },
    onError: () => {
      toast.error('حدث خطأ أثناء تحديث الملف الشخصي');
    }
  });

  const updateSettingsMutation = useMutation(
    (settingsData) => Promise.resolve(settingsData), // Mock implementation
    {
    onSuccess: () => {
      toast.success('تم حفظ الإعدادات بنجاح');
      queryClient.invalidateQueries('settings');
    },
    onError: () => {
      toast.error('حدث خطأ أثناء حفظ الإعدادات');
    }
  });

  const changePasswordMutation = useMutation(
    (passwordData) => Promise.resolve(passwordData), // Mock implementation
    {
    onSuccess: () => {
      toast.success('تم تغيير كلمة المرور بنجاح');
      setProfileData(prev => ({
        ...prev,
        current_password: '',
        new_password: '',
        confirm_password: ''
      }));
    },
    onError: () => {
      toast.error('حدث خطأ أثناء تغيير كلمة المرور');
    }
  });

  // Check authentication after all hooks
  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-600">يرجى تسجيل الدخول للوصول إلى هذه الصفحة</p>
        </div>
      </div>
    );
  }

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileData);
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (profileData.new_password !== profileData.confirm_password) {
      toast.error('كلمة المرور الجديدة غير متطابقة');
      return;
    }
    changePasswordMutation.mutate({
      current_password: profileData.current_password,
      new_password: profileData.new_password
    });
  };

  const handleAppearanceSave = () => {
    updateSettingsMutation.mutate({ appearance: appearanceSettings });
  };

  const handleBusinessSave = () => {
    updateSettingsMutation.mutate({ business: businessSettings });
  };

  const handleSystemSave = () => {
    updateSettingsMutation.mutate({ system: systemSettings });
  };

  const TabButton = ({ id, title, icon: Icon, isActive }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-3 px-6 py-4 rounded-lg transition-colors duration-200 ${
        isActive 
          ? 'bg-primary-600 text-white' 
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{title}</span>
    </button>
  );

  const SettingsCard = ({ title, children }) => (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-6">{title}</h2>
      {children}
    </div>
  );

  if (profileLoading || settingsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">⚙️ الإعدادات والملف الشخصي</h1>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-4 mb-8">
        <TabButton
          id="profile"
          title="👤 الملف الشخصي"
          icon={User}
          isActive={activeTab === 'profile'}
        />
        <TabButton
          id="appearance"
          title="🎨 المظهر"
          icon={Palette}
          isActive={activeTab === 'appearance'}
        />
        <TabButton
          id="business"
          title="🏢 معلومات الشركة"
          icon={Building}
          isActive={activeTab === 'business'}
        />
        <TabButton
          id="system"
          title="⚙️ إعدادات النظام"
          icon={Settings}
          isActive={activeTab === 'system'}
        />
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <SettingsCard title="المعلومات الشخصية">
            <form onSubmit={handleProfileSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم المستخدم:</label>
                  <input
                    type="text"
                    value={profileData.username}
                    onChange={(e) => setProfileData(prev => ({ ...prev, username: e.target.value }))}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني:</label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الاسم الأول:</label>
                  <input
                    type="text"
                    value={profileData.first_name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, first_name: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الاسم الأخير:</label>
                  <input
                    type="text"
                    value={profileData.last_name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, last_name: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف:</label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
                disabled={updateProfileMutation.isLoading}
              >
                <Save size={20} />
                {updateProfileMutation.isLoading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </button>
            </form>
          </SettingsCard>

          <SettingsCard title="تغيير كلمة المرور">
            <form onSubmit={handlePasswordChange} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">كلمة المرور الحالية:</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={profileData.current_password}
                      onChange={(e) => setProfileData(prev => ({ ...prev, current_password: e.target.value }))}
                      className="input-field pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">كلمة المرور الجديدة:</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={profileData.new_password}
                      onChange={(e) => setProfileData(prev => ({ ...prev, new_password: e.target.value }))}
                      className="input-field pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">تأكيد كلمة المرور الجديدة:</label>
                  <input
                    type="password"
                    value={profileData.confirm_password}
                    onChange={(e) => setProfileData(prev => ({ ...prev, confirm_password: e.target.value }))}
                    className="input-field"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
                disabled={changePasswordMutation.isLoading}
              >
                <Key size={20} />
                {changePasswordMutation.isLoading ? 'جاري التغيير...' : 'تغيير كلمة المرور'}
              </button>
            </form>
          </SettingsCard>
        </div>
      )}

      {/* Appearance Tab */}
      {activeTab === 'appearance' && (
        <SettingsCard title="إعدادات المظهر">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">نوع الخط:</label>
                <select
                  value={appearanceSettings.fontFamily}
                  onChange={(e) => setAppearanceSettings(prev => ({ ...prev, fontFamily: e.target.value }))}
                  className="input-field"
                >
                  <option value="Segoe UI">Segoe UI</option>
                  <option value="Arial">Arial</option>
                  <option value="Tahoma">Tahoma</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Calibri">Calibri</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">حجم الخط:</label>
                <input
                  type="number"
                  min="8"
                  max="24"
                  value={appearanceSettings.fontSize}
                  onChange={(e) => setAppearanceSettings(prev => ({ ...prev, fontSize: parseInt(e.target.value) }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">اللون الأساسي:</label>
                <input
                  type="color"
                  value={appearanceSettings.primaryColor}
                  onChange={(e) => setAppearanceSettings(prev => ({ ...prev, primaryColor: e.target.value }))}
                  className="w-full h-12 rounded-lg border border-gray-300 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">المظهر:</label>
                <select
                  value={appearanceSettings.theme}
                  onChange={(e) => setAppearanceSettings(prev => ({ ...prev, theme: e.target.value }))}
                  className="input-field"
                >
                  <option value="light">فاتح</option>
                  <option value="dark">داكن</option>
                  <option value="auto">تلقائي</option>
                </select>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">معاينة:</h3>
              <p 
                className="text-lg"
                style={{
                  fontFamily: appearanceSettings.fontFamily,
                  fontSize: `${appearanceSettings.fontSize}px`,
                  color: appearanceSettings.primaryColor
                }}
              >
                هذا مثال على النص مع الإعدادات المختارة
              </p>
            </div>

            <button
              onClick={handleAppearanceSave}
              className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
              disabled={updateSettingsMutation.isLoading}
            >
              <Save size={20} />
              {updateSettingsMutation.isLoading ? 'جاري الحفظ...' : 'حفظ إعدادات المظهر'}
            </button>
          </div>
        </SettingsCard>
      )}

      {/* Business Tab */}
      {activeTab === 'business' && (
        <SettingsCard title="معلومات الشركة">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">اسم الشركة:</label>
                <input
                  type="text"
                  value={businessSettings.companyName}
                  onChange={(e) => setBusinessSettings(prev => ({ ...prev, companyName: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف:</label>
                <input
                  type="tel"
                  value={businessSettings.phoneNumber}
                  onChange={(e) => setBusinessSettings(prev => ({ ...prev, phoneNumber: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني:</label>
                <input
                  type="email"
                  value={businessSettings.email}
                  onChange={(e) => setBusinessSettings(prev => ({ ...prev, email: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">الموقع الإلكتروني:</label>
                <input
                  type="url"
                  value={businessSettings.website}
                  onChange={(e) => setBusinessSettings(prev => ({ ...prev, website: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">العنوان:</label>
              <textarea
                value={businessSettings.address}
                onChange={(e) => setBusinessSettings(prev => ({ ...prev, address: e.target.value }))}
                rows="3"
                className="input-field"
              />
            </div>

            <button
              onClick={handleBusinessSave}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
              disabled={updateSettingsMutation.isLoading}
            >
              <Save size={20} />
              {updateSettingsMutation.isLoading ? 'جاري الحفظ...' : 'حفظ معلومات الشركة'}
            </button>
          </div>
        </SettingsCard>
      )}

      {/* System Tab */}
      {activeTab === 'system' && (
        <SettingsCard title="إعدادات النظام">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <h3 className="font-medium text-gray-800">النسخ الاحتياطي التلقائي</h3>
                  <p className="text-sm text-gray-600">إنشاء نسخة احتياطية تلقائية للبيانات</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={systemSettings.autoBackup}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, autoBackup: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">عدد أيام النسخ الاحتياطي:</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={systemSettings.backupDays}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, backupDays: parseInt(e.target.value) }))}
                  className="input-field"
                  disabled={!systemSettings.autoBackup}
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <h3 className="font-medium text-gray-800">الإشعارات</h3>
                  <p className="text-sm text-gray-600">تفعيل الإشعارات في النظام</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={systemSettings.notifications}
                    onChange={(e) => setSystemSettings(prev => ({ ...prev, notifications: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">اللغة:</label>
                <select
                  value={systemSettings.language}
                  onChange={(e) => setSystemSettings(prev => ({ ...prev, language: e.target.value }))}
                  className="input-field"
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleSystemSave}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors duration-200"
              disabled={updateSettingsMutation.isLoading}
            >
              <Save size={20} />
              {updateSettingsMutation.isLoading ? 'جاري الحفظ...' : 'حفظ إعدادات النظام'}
            </button>
          </div>
        </SettingsCard>
      )}
    </div>
  );
};

export default Profile;
