const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();

    console.log("Deploying contracts with the account:", deployer.address);

    // 1. Deploy GOVToken
    const GOVToken = await ethers.getContractFactory("GOVToken");
    const govToken = await GOVToken.deploy("Governance Token", "GOV", ethers.parseEther("1000000"));
    await govToken.waitForDeployment();
    console.log("GOVToken deployed to:", await govToken.getAddress());

    // 2. Deploy DAOTimelock
    const minDelay = 1;
    const DAOTimelock = await ethers.getContractFactory("DAOTimelock");
    const timelock = await DAOTimelock.deploy(minDelay, [], [], deployer.address);
    await timelock.waitForDeployment();
    console.log("DAOTimelock deployed to:", await timelock.getAddress());

    // 3. Deploy DAOGovernor
    const DAOGovernor = await ethers.getContractFactory("DAOGovernor");
    const governor = await DAOGovernor.deploy(
        "DAO Governor",
        await govToken.getAddress(),
        await timelock.getAddress(),
        1,
        10,
        ethers.parseEther("0"),
        4,
        deployer.address
    );
    await governor.waitForDeployment();
    console.log("DAOGovernor deployed to:", await governor.getAddress());

    // 4. Deploy Treasury
    const Treasury = await ethers.getContractFactory("Treasury");
    const treasury = await Treasury.deploy();
    await treasury.waitForDeployment();
    console.log("Treasury deployed to:", await treasury.getAddress());

    // 5. Setting up Roles
    console.log("Setting up roles...");

    const proposerRole = await timelock.PROPOSER_ROLE();
    const executorRole = await timelock.EXECUTOR_ROLE();

    await timelock.grantRole(proposerRole, await governor.getAddress());
    await timelock.grantRole(executorRole, ethers.ZeroAddress);
    await treasury.transferOwnership(await timelock.getAddress());
    console.log("Treasury ownership transferred to Timelock");

    console.log("Deployment and configuration complete!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
