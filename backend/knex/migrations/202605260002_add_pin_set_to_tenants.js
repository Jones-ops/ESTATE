exports.up = async function (knex) {
  await knex.schema.table('tenants', (table) => {
    table.boolean('pin_set').notNullable().defaultTo(false);
  });

  await knex('tenants').update({ pin_set: true });
};

exports.down = async function (knex) {
  await knex.schema.table('tenants', (table) => {
    table.dropColumn('pin_set');
  });
};
