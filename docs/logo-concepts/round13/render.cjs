const sharp=require('../../../node_modules/sharp');
Promise.all([sharp('identity.svg').png().toFile('identity.png'),sharp('app-icon.svg',{density:144}).resize(1024).png().toFile('app-icon.png')]).then(()=>console.log('ok'));
