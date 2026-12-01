export const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'vi', name: 'Tiếng Việt' },
] as const;

export const DEFAULT_TRANSLATIONS: Record<string, { en: string; vi: string }> = {
  'app.title': {
    en: 'Internal Payment System',
    vi: 'Hệ thống Thanh toán Nội bộ',
  },
  'app.description': {
    en: 'Enterprise Internal Payment ERP',
    vi: 'Hệ thống Quản lý Thanh toán Nội bộ Doanh nghiệp',
  },
  'app.shortTitle': {
    en: 'IPS',
    vi: 'IPS',
  },
  'auth.welcomeBack': {
    en: 'Welcome Back',
    vi: 'Chào mừng trở lại',
  },
  'auth.signInPrompt': {
    en: 'Please sign in to your account',
    vi: 'Vui lòng đăng nhập vào tài khoản của bạn',
  },
  'auth.signIn': {
    en: 'Sign In',
    vi: 'Đăng nhập',
  },
  'auth.username': {
    en: 'Username',
    vi: 'Tên đăng nhập',
  },
  'auth.password': {
    en: 'Password',
    vi: 'Mật khẩu',
  },
  'auth.usernameRequired': {
    en: 'Please input your Username!',
    vi: 'Vui lòng nhập tên đăng nhập!',
  },
  'auth.passwordRequired': {
    en: 'Please input your Password!',
    vi: 'Vui lòng nhập mật khẩu!',
  },
  'auth.loginSuccess': {
    en: 'Login successful',
    vi: 'Đăng nhập thành công',
  },
  'auth.loginFailed': {
    en: 'Invalid username or password',
    vi: 'Tên đăng nhập hoặc mật khẩu không đúng',
  },
  'auth.logout': {
    en: 'Logout',
    vi: 'Đăng xuất',
  },
  'auth.profile': {
    en: 'Profile',
    vi: 'Hồ sơ',
  },
  'common.loading': {
    en: 'Loading...',
    vi: 'Đang tải...',
  },
  'common.save': {
    en: 'Save',
    vi: 'Lưu',
  },
  'common.cancel': {
    en: 'Cancel',
    vi: 'Hủy',
  },
  'common.confirm': {
    en: 'Confirm',
    vi: 'Xác nhận',
  },
  'common.delete': {
    en: 'Delete',
    vi: 'Xóa',
  },
  'common.edit': {
    en: 'Edit',
    vi: 'Sửa',
  },
  'common.create': {
    en: 'Create',
    vi: 'Tạo mới',
  },
  'common.search': {
    en: 'Search',
    vi: 'Tìm kiếm',
  },
  'common.noData': {
    en: 'No data',
    vi: 'Không có dữ liệu',
  },
  'common.back': {
    en: 'Back',
    vi: 'Quay lại',
  },
  'common.next': {
    en: 'Next',
    vi: 'Tiếp theo',
  },
  'common.submit': {
    en: 'Submit',
    vi: 'Gửi',
  },
  'nav.dashboard': {
    en: 'Dashboard',
    vi: 'Bảng điều khiển',
  },
  'nav.approval': {
    en: 'Approval',
    vi: 'Phê duyệt',
  },
  'nav.budget': {
    en: 'Budget',
    vi: 'Ngân sách',
  },
  'nav.transaction': {
    en: 'Transaction',
    vi: 'Giao dịch',
  },
  'nav.workflow': {
    en: 'Workflow',
    vi: 'Luồng công việc',
  },
  'nav.admin': {
    en: 'Admin',
    vi: 'Quản trị',
  },
};
