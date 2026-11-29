// Re-register slash commands globally and clear any leftover per-guild copies (which show up as duplicates)
require('dotenv').config();
const { REST, Routes } = require('discord.js');
const { commands } = require('./commandDefinitions');

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    const { id: appId } = await rest.get(Routes.currentApplication());
    await rest.put(Routes.applicationCommands(appId), { body: commands });
    console.log(`Registered ${commands.length} global commands.`);
    for (const guild of await rest.get(Routes.userGuilds())) {
      const existing = await rest.get(Routes.applicationGuildCommands(appId, guild.id)).catch(() => []);
      if (existing.length) {
        await rest.put(Routes.applicationGuildCommands(appId, guild.id), { body: [] });
        console.log(`Cleared ${existing.length} duplicate guild commands in ${guild.name} (${guild.id}).`);
      }
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
})();
