const jwtConfig = {
  secret: process.env.JWT_SECRET || 'default_secret_key_change_in_production',
  expiresIn: process.env.JWT_EXPIRE || '7d',
  algorithm: 'HS256',
  issuer: 'school-management-api',
  audience: 'school-management-users',
};

const getTokenOptions = () => ({
  expiresIn: jwtConfig.expiresIn,
  algorithm: jwtConfig.algorithm,
  issuer: jwtConfig.issuer,
  audience: jwtConfig.audience,
});

const getVerifyOptions = () => ({
  algorithms: [jwtConfig.algorithm],
  issuer: jwtConfig.issuer,
  audience: jwtConfig.audience,
});

module.exports = {
  jwtConfig,
  getTokenOptions,
  getVerifyOptions,
};
