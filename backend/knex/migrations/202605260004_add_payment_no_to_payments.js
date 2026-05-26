exports.up = async function (knex) {
  await knex.schema.table('payments', (table) => {
    table.string('payment_no');
  });
};

exports.down = async function (knex) {
  await knex.schema.table('payments', (table) => {
    table.dropColumn('payment_no');
  });
};
