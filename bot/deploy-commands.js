const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const { readDirectoryRecursive } = require('./helper/helper.js');
require('dotenv').config(); // For environment variables like TOKEN, CLIENT_ID, GUILD_ID

const commands = [];
const commandsPath = path.join(__dirname, 'slash-commands');
const commandFiles = readDirectoryRecursive(commandsPath);

for (const file of commandFiles) {
    const filePath = file;
    console.log(`Loading command file: ${filePath}`);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
    } else {
        console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

const rest = new REST().setToken(process.env.DiscordBotToken);

(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);

        const data = await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), // Or Routes.applicationCommands for global commands
            { body: commands },
        );

        console.log(`Successfully reloaded ${data.length} application (/) commands.`);
    } catch (error) {
        console.error(error);
    }
})();

