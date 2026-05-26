exports.up = async function (knex) {
  await knex.schema.table('houses', (table) => {
    table.integer('rent_due_day').notNullable().defaultTo(5);
  });
};

exports.down = async function (knex) {
  await knex.schema.table('houses', (table) => {
    table.dropColumn('rent_due_day');
  });
};
