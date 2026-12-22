// MODIFY rather than changeColumn, which would add a second unique index for the column.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      'ALTER TABLE `Urls` MODIFY `longUrl` VARCHAR(255) COLLATE utf8mb4_bin NOT NULL',
    );
  },

  // Fails when two stored URLs differ only in case, which the default collation cannot hold.
  async down(queryInterface) {
    await queryInterface.sequelize.query('ALTER TABLE `Urls` MODIFY `longUrl` VARCHAR(255) NOT NULL');
  },
};
