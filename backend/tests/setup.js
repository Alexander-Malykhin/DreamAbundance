// Только окружение тестов: никакие модули приложения здесь не импортируются.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'test-only-secret-for-local-automated-tests-at-least-32-characters';
process.env.JWT_EXPIRES_IN ??= '8h';
process.env.DB_NAME ??= 'dream_abundance_test';
process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'dream_api_test';
process.env.DB_PASSWORD ??= '';
process.env.DB_LOGGING = 'false';
