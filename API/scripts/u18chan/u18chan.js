const { JSDOM } = require('jsdom');

function Parse(htmlString){

    const dom =  new JSDOM(htmlString);
    let document = dom.window.document;
    let removed = 0
    var array = [];
    var links = document.getElementsByTagName("a");
    for(var i=0, max=links.length; i<max; i++) {
        array.push(links[i].href);
    }
    var valid_urls = []
    for(let i=0, max=array.length; i<max;i++) {
        possible_url = array[i];

        if (possible_url.match("https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*).jpg|.png|.gif$")!=null) {
            valid_urls.push(possible_url);
            removed++;
        }

    }
    console.log(`Found ${valid_urls.length} valid urls`);
    console.log(`Removed  ${removed} invalid urls`);


    const uniqueArray = new Map();
    const thing = []

    valid_urls.forEach(valid_url => {
        if(!uniqueArray.has(valid_url)) {
            uniqueArray.set(valid_url, valid_url);
            thing.push(valid_url);
        }
    })



    return thing;
}


module.exports ={
    parse: Parse
}


