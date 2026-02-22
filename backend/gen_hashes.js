const bcrypt = require('bcrypt');
const fs = require('fs');

async function go() {
    const admin = await bcrypt.hash('admin', 10);
    const staff = await bcrypt.hash('staff', 10);
    const customer = await bcrypt.hash('customer', 10);

    const content = `ADMIN:${admin}\nSTAFF:${staff}\nCUSTOMER:${customer}`;
    fs.writeFileSync('hashes.txt', content);
}

go();
