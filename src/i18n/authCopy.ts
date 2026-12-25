import type { Language } from './translations.ts';

export interface AuthModalCopy {
  titleAccount: string;
  titleAuth: string;
  subtitleAuth: string;
  closeLabel: string;
  tabProfile: string;
  tabAccountsDb: string;
  tabGmail: string;
  googleBtn: string;
  googleHint: string;
  orEmail: string;
  tabLogin: string;
  tabEmailCode: string;
  tabRegister: string;
  nameLabel: string;
  namePlaceholder: string;
  nicknameLabel: string;
  nicknamePlaceholder: string;
  nicknameHint: string;
  nickChecking: string;
  nickAvailable: string;
  nickTaken: string;
  nickInvalid: string;
  languageLabel: string;
  emailLabel: string;
  passwordLabel: string;
  confirmPasswordLabel: string;
  forgotLink: string;
  loginBtn: string;
  registerBtn: string;
  checkingBtn: string;
  minLenRule: string;
  mixRule: string;
  passMatch: string;
  passMismatch: string;
  saveProfileBtn: string;
  savingProfileBtn: string;
  profileSaved: string;
  editProfileTitle: string;
  accountsDbTitle: string;
  accountsDbSubtitle: string;
  accountsSearchPlaceholder: string;
  accountsEmpty: string;
  accountsTotal: string;
  accountsRefresh: string;
  roleAdmin: string;
  roleUser: string;
  verifiedLabel: string;
  unverifiedLabel: string;
  accessLevelLabel: string;
  gmailStatusLabel: string;
  gmailConnected: string;
  gmailNotRequested: string;
  logoutBtn: string;
  sendTempPassBtn: string;
  sendTempPassHint: string;
  sendFirebaseResetBtn: string;
  firebaseResetSent: string;
  smtpMissingNotice: string;
  otpEmailLabel: string;
  otpGetCodeBtn: string;
  otpResendBtn: string;
  otpCodeLabel: string;
  otpSubmitBtn: string;
  forgotTitle: string;
  backToLogin: string;
  back: string;
  sendResetCodeBtn: string;
  newPasswordLabel: string;
  resetPasswordBtn: string;
  verifyEmailTitle: string;
  activateAccountBtn: string;
  resendBtn: string;
  retryBtn: string;
  planBasic: string;
}

export const AUTH_COPY: Record<Language, AuthModalCopy> = {
  ru: {
    titleAccount: 'Кабинет аккаунта',
    titleAuth: 'Регистрация и вход',
    subtitleAuth: 'Google, Email + пароль, база ников и выбор языка',
    closeLabel: 'Закрыть окно',
    tabProfile: 'Профиль',
    tabAccountsDb: 'База аккаунтов',
    tabGmail: 'Gmail',
    googleBtn: 'Регистрация / Вход через Google',
    googleHint: 'Настоящий вход через аккаунт Google (автоматически сохраняется в базе аккаунтов)',
    orEmail: 'или по почте и паролю',
    tabLogin: 'Вход',
    tabEmailCode: 'Код / Пароль',
    tabRegister: 'Регистрация',
    nameLabel: 'Имя',
    namePlaceholder: 'Например: Амаржаргал или Айжан',
    nicknameLabel: 'Уникальный никнейм',
    nicknamePlaceholder: 'например: amar_dev',
    nicknameHint: '2–32 символа: буквы (RU/MN/EN), цифры, точка, дефис или _',
    nickChecking: 'Проверка...',
    nickAvailable: 'Никнейм свободен',
    nickTaken: 'Этот никнейм уже занят',
    nickInvalid: 'Недопустимые символы или короче 2 знаков',
    languageLabel: 'Язык интерфейса',
    emailLabel: 'Email',
    passwordLabel: 'Пароль',
    confirmPasswordLabel: 'Подтвердите пароль',
    forgotLink: 'Забыли? / Прислать на email',
    loginBtn: 'Войти в аккаунт',
    registerBtn: 'Создать аккаунт',
    checkingBtn: 'Проверка...',
    minLenRule: 'Минимум 8 символов',
    mixRule: 'Буква и цифра/символ',
    passMatch: 'Пароли совпадают',
    passMismatch: 'Не совпадают',
    saveProfileBtn: 'Сохранить профиль',
    savingProfileBtn: 'Сохранение...',
    profileSaved: 'Имя, никнейм и язык сохранены в базе.',
    editProfileTitle: 'Имя, никнейм и язык',
    accountsDbTitle: 'База аккаунтов',
    accountsDbSubtitle: 'Зарегистрированные пользователи, имена, никнеймы и способы входа',
    accountsSearchPlaceholder: 'Поиск по имени, @нику или email...',
    accountsEmpty: 'Аккаунты не найдены.',
    accountsTotal: 'Всего',
    accountsRefresh: 'Обновить',
    roleAdmin: 'Администратор',
    roleUser: 'Ученик',
    verifiedLabel: 'Подтверждён',
    unverifiedLabel: 'Ожидает',
    accessLevelLabel: 'Уровень доступа:',
    gmailStatusLabel: 'Google Gmail (доп. доступ):',
    gmailConnected: 'Подключено',
    gmailNotRequested: 'Не запрошен (вход без лишних прав)',
    logoutBtn: 'Выйти из аккаунта',
    sendTempPassBtn: 'Прислать одноразовый пароль на Email',
    sendTempPassHint: 'Сработает один раз (10 мин) — постоянный пароль не изменится.',
    sendFirebaseResetBtn: 'Сбросить через письмо Firebase',
    firebaseResetSent: 'Письмо для сброса пароля отправлено через Firebase Auth (если Email/Password включён в Firebase Console).',
    smtpMissingNotice: 'Почтовый сервер (SMTP / Resend) ещё не подключён в переменных среды. Вы можете войти через Google, по своему паролю или отправить сброс через Firebase.',
    otpEmailLabel: 'Email для получения кода или пароля',
    otpGetCodeBtn: 'Получить код',
    otpResendBtn: 'Отправить снова',
    otpCodeLabel: '6-значный код из письма',
    otpSubmitBtn: 'Подтвердить и войти',
    forgotTitle: 'Восстановление и пароль на Email',
    backToLogin: 'Назад ко входу',
    back: 'Назад',
    sendResetCodeBtn: 'Отправить 6-значный код сброса',
    newPasswordLabel: 'Новый пароль',
    resetPasswordBtn: 'Сменить пароль',
    verifyEmailTitle: 'Подтверждение Email',
    activateAccountBtn: 'Активировать аккаунт',
    resendBtn: 'Отправить снова',
    retryBtn: 'Повторить попытку',
    planBasic: 'Базовый',
  },
  mn: {
    titleAccount: 'Бүртгэлийн өрөө',
    titleAuth: 'Бүртгүүлэх ба нэвтрэх',
    subtitleAuth: 'Google, Имэйл + нууц үг, хоч (nickname) болон хэл сонголт',
    closeLabel: 'Цонх хаах',
    tabProfile: 'Профайл',
    tabAccountsDb: 'Бүртгэлийн сан',
    tabGmail: 'Gmail',
    googleBtn: 'Google-ээр бүртгүүлэх / нэвтрэх',
    googleHint: 'Google бүртгэлээр бодит нэвтрэлт (бүртгэлийн санд автоматаар хадгалагдана)',
    orEmail: 'эсвэл имэйл, нууц үгээр',
    tabLogin: 'Нэвтрэх',
    tabEmailCode: 'Код / Нууц үг',
    tabRegister: 'Бүртгүүлэх',
    nameLabel: 'Нэр',
    namePlaceholder: 'Жишээ нь: Амаржаргал эсвэл Тэмүүлэн',
    nicknameLabel: 'Давтагдахгүй хоч (nickname)',
    nicknamePlaceholder: 'жишээ: amar_dev',
    nicknameHint: '2–32 тэмдэгт: үсэг (MN/RU/EN), тоо, цэг, зураас эсвэл _',
    nickChecking: 'Шалгаж байна...',
    nickAvailable: 'Энэ хоч чөлөөтэй байна',
    nickTaken: 'Энэ хоч аль хэдийн бүртгэгдсэн',
    nickInvalid: 'Буруу тэмдэгт эсвэл 2-оос богино',
    languageLabel: 'Интерфейсийн хэл',
    emailLabel: 'Имэйл',
    passwordLabel: 'Нууц үг',
    confirmPasswordLabel: 'Нууц үг давтах',
    forgotLink: 'Мартсан уу? / Имэйлээр авах',
    loginBtn: 'Нэвтрэх',
    registerBtn: 'Бүртгэл үүсгэх',
    checkingBtn: 'Шалгаж байна...',
    minLenRule: 'Хамгийн багадаа 8 тэмдэгт',
    mixRule: 'Үсэг ба тоо/тэмдэгт',
    passMatch: 'Нууц үг таарч байна',
    passMismatch: 'Таарахгүй байна',
    saveProfileBtn: 'Профайл хадгалах',
    savingProfileBtn: 'Хадгалж байна...',
    profileSaved: 'Нэр, хоч, хэл амжилттай хадгалагдлаа.',
    editProfileTitle: 'Нэр, хоч болон хэл',
    accountsDbTitle: 'Бүртгэлийн мэдээллийн сан',
    accountsDbSubtitle: 'Бүртгэгдсэн хэрэглэгчид, нэрс, хоч болон нэвтрэх арга',
    accountsSearchPlaceholder: 'Нэр, @хоч эсвэл имэйлээр хайх...',
    accountsEmpty: 'Бүртгэл олдсонгүй.',
    accountsTotal: 'Нийт',
    accountsRefresh: 'Шинэчлэх',
    roleAdmin: 'Администратор',
    roleUser: 'Сурагч',
    verifiedLabel: 'Баталгаажсан',
    unverifiedLabel: 'Хүлээгдэж буй',
    accessLevelLabel: 'Хандалтын түвшин:',
    gmailStatusLabel: 'Google Gmail (нэмэлт эрх):',
    gmailConnected: 'Холбогдсон',
    gmailNotRequested: 'Хүсээгүй (нэмэлт эрхгүй нэвтрэлт)',
    logoutBtn: 'Бүртгэлээс гарах',
    sendTempPassBtn: 'Нэг удаагийн нууц үг имэйлээр авах',
    sendTempPassHint: '10 минутад нэг удаа хүчинтэй — үндсэн нууц үг өөрчлөгдөхгүй.',
    sendFirebaseResetBtn: 'Firebase имэйлээр нууц үг сэргээх',
    firebaseResetSent: 'Firebase Auth-аар нууц үг сэргээх захиа илгээлээ.',
    smtpMissingNotice: 'Имэйл сервер (SMTP / Resend) тохируулаагүй байна. Google, үндсэн нууц үг эсвэл Firebase сэргээлт ашиглана уу.',
    otpEmailLabel: 'Код эсвэл нууц үг авах имэйл',
    otpGetCodeBtn: 'Код авах',
    otpResendBtn: 'Дахин илгээх',
    otpCodeLabel: 'Имэйлээр ирсэн 6 оронтой код',
    otpSubmitBtn: 'Баталгаажуулан нэвтрэх',
    forgotTitle: 'Нууц үг сэргээх ба имэйлээр авах',
    backToLogin: 'Нэвтрэх рүү буцах',
    back: 'Буцах',
    sendResetCodeBtn: '6 оронтой сэргээх код илгээх',
    newPasswordLabel: 'Шинэ нууц үг',
    resetPasswordBtn: 'Нууц үг солих',
    verifyEmailTitle: 'Имэйл баталгаажуулалт',
    activateAccountBtn: 'Бүртгэл идэвхжүүлэх',
    resendBtn: 'Дахин илгээх',
    retryBtn: 'Дахин оролдох',
    planBasic: 'Энгийн',
  },
  en: {
    titleAccount: 'Account Center',
    titleAuth: 'Sign Up & Sign In',
    subtitleAuth: 'Google, Email + password, nickname database & language switcher',
    closeLabel: 'Close dialog',
    tabProfile: 'Profile',
    tabAccountsDb: 'Accounts DB',
    tabGmail: 'Gmail',
    googleBtn: 'Sign up / Sign in with Google',
    googleHint: 'Real Google sign-in (automatically stored in the accounts database)',
    orEmail: 'or with email & password',
    tabLogin: 'Sign in',
    tabEmailCode: 'Code / Password',
    tabRegister: 'Register',
    nameLabel: 'Full name',
    namePlaceholder: 'e.g. Amarjargal or Alex',
    nicknameLabel: 'Unique nickname',
    nicknamePlaceholder: 'e.g. amar_dev',
    nicknameHint: '2–32 chars: letters (EN/RU/MN), digits, dot, hyphen or _',
    nickChecking: 'Checking...',
    nickAvailable: 'Nickname is available',
    nickTaken: 'This nickname is already taken',
    nickInvalid: 'Invalid characters or shorter than 2 chars',
    languageLabel: 'Interface language',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm password',
    forgotLink: 'Forgot? / Send to email',
    loginBtn: 'Sign in',
    registerBtn: 'Create account',
    checkingBtn: 'Checking...',
    minLenRule: 'At least 8 characters',
    mixRule: 'Letter + digit or symbol',
    passMatch: 'Passwords match',
    passMismatch: 'Do not match',
    saveProfileBtn: 'Save profile',
    savingProfileBtn: 'Saving...',
    profileSaved: 'Name, nickname, and language saved.',
    editProfileTitle: 'Name, nickname & language',
    accountsDbTitle: 'Accounts Database',
    accountsDbSubtitle: 'Registered users, names, nicknames, and sign-in methods',
    accountsSearchPlaceholder: 'Search by name, @nickname, or email...',
    accountsEmpty: 'No accounts found.',
    accountsTotal: 'Total',
    accountsRefresh: 'Refresh',
    roleAdmin: 'Admin',
    roleUser: 'Learner',
    verifiedLabel: 'Verified',
    unverifiedLabel: 'Pending',
    accessLevelLabel: 'Access level:',
    gmailStatusLabel: 'Google Gmail (optional scope):',
    gmailConnected: 'Connected',
    gmailNotRequested: 'Not requested (minimal sign-in scopes)',
    logoutBtn: 'Sign out',
    sendTempPassBtn: 'Email one-time login password',
    sendTempPassHint: 'Works once (10 min) without changing your permanent password.',
    sendFirebaseResetBtn: 'Send Firebase reset email',
    firebaseResetSent: 'Password reset email sent via Firebase Auth (requires Email/Password enabled in Firebase Console).',
    smtpMissingNotice: 'Server email transport (SMTP / Resend) is not configured yet. Sign in with Google, your password, or Firebase reset email.',
    otpEmailLabel: 'Email to receive code or password',
    otpGetCodeBtn: 'Send code',
    otpResendBtn: 'Resend',
    otpCodeLabel: '6-digit code from email',
    otpSubmitBtn: 'Verify & sign in',
    forgotTitle: 'Password recovery & email login',
    backToLogin: 'Back to sign in',
    back: 'Back',
    sendResetCodeBtn: 'Send 6-digit reset code',
    newPasswordLabel: 'New password',
    resetPasswordBtn: 'Update password',
    verifyEmailTitle: 'Verify Email',
    activateAccountBtn: 'Activate account',
    resendBtn: 'Resend',
    retryBtn: 'Try again',
    planBasic: 'Basic',
  },
};
