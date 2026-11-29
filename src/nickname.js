// Per-server "now watching" indicator via the bot's nickname (presence/status is global, nicknames are per guild).
// Driven only by playback webhooks (Plex/Tautulli "play"), never assumed from the schedule.
// The bot's previous nickname is saved in guild config and restored when that movie is archived or the event stops.
const { getGuildConfig, setGuildConfig } = require('./guildConfig');
const { logBot } = require('./logger');

const PREFIX = '🎬 ';
const MAX_NICK = 32; // Discord limit

function watchingNick(title) {
  const room = MAX_NICK - PREFIX.length;
  return PREFIX + (title.length > room ? title.slice(0, room - 1) + '…' : title);
}

function fetchBotMember(guild) {
  return guild.members.fetch({ user: guild.client.user.id, force: true });
}

async function setNick(me, nick) {
  if (me.nickname === nick) return;
  await me.setNickname(nick, 'Movie night');
}

// Show "🎬 <title>" as the bot's nickname in this guild for the given scheduled movie
async function setWatching(guild, movie) {
  try {
    const config = getGuildConfig(guild.id);
    const me = await fetchBotMember(guild);
    const savedNickname = config.watchingNickActive ? config.savedNickname : me.nickname;
    await setNick(me, watchingNick(movie.title));
    setGuildConfig(guild.id, { watchingNickActive: true, savedNickname: savedNickname ?? null, watchingMovieId: movie.id });
  } catch (e) {
    logBot(`Couldn't set watching nickname in guild ${guild.id}: ${e.message}`);
  }
}

// Restore the bot's previous nickname (no-op if no event nickname is active)
async function clearWatching(guild) {
  const config = getGuildConfig(guild.id);
  if (!config.watchingNickActive) return;
  try {
    await setNick(await fetchBotMember(guild), config.savedNickname ?? null);
    setGuildConfig(guild.id, { watchingNickActive: false, savedNickname: null, watchingMovieId: null });
  } catch (e) {
    logBot(`Couldn't restore nickname in guild ${guild.id}: ${e.message}`);
  }
}

// After movies are archived: restore the nickname if one of them is the movie currently shown.
// (The next movie of a double feature is shown when its own "play" webhook arrives.)
async function clearWatchingIfArchived(guild, archivedIds) {
  const { watchingNickActive, watchingMovieId } = getGuildConfig(guild.id);
  if (watchingNickActive && archivedIds.map(String).includes(String(watchingMovieId))) await clearWatching(guild);
}

module.exports = { setWatching, clearWatching, clearWatchingIfArchived };
