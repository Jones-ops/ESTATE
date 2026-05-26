const bcrypt = require('bcryptjs');

exports.seed = async function (knex) {
  await knex('admins').del();
  const hash = await bcrypt.hash('admin123', 12);
  await knex('admins').insert([
    { name: 'Estate Admin', email: 'admin@estate.com', password_hash: hash },
  ]);
};
