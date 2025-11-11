// Require the necessary discord.js classes
const { Client, Collection, Events, GatewayIntentBits } = require('discord.js')
const fs = require('node:fs');
const path = require('node:path');
const { readDirectoryRecursive } = require('./helper/helper.js');
// Create a new client instance
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent,GatewayIntentBits.GuildVoiceStates] });
require('dotenv').config();

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'slash-commands');
const commandFiles = readDirectoryRecursive(commandsPath);

for (const file of commandFiles) {
   ;
    const command = require(file);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.commands.get(interaction.commandName);

    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
        } else {
            await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
        }
    }
});


// Login to Discord with your bot's token
client.login(process.env.DiscordBotToken);
