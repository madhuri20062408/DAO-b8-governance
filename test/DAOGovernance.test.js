const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("DAO Governance System", function () {
    let govToken;
    let timelock;
    let governor;
    let treasury;
    let deployer;
    let proposer;
    let voter1;
    let voter2;
    let other;

    const MIN_DELAY = 1;
    const VOTING_DELAY = 1;
    const VOTING_PERIOD = 10;
    const QUORUM_PERCENTAGE = 4;
    const PROPOSAL_THRESHOLD = 0;

    beforeEach(async function () {
        [deployer, proposer, voter1, voter2, other] = await ethers.getSigners();

        const GOVToken = await ethers.getContractFactory("GOVToken");
        govToken = await GOVToken.deploy("Governance Token", "GOV", ethers.parseEther("1000"));
        await govToken.waitForDeployment();

        const DAOTimelock = await ethers.getContractFactory("DAOTimelock");
        timelock = await DAOTimelock.deploy(MIN_DELAY, [], [], deployer.address);
        await timelock.waitForDeployment();

        const DAOGovernor = await ethers.getContractFactory("DAOGovernor");
        governor = await DAOGovernor.deploy(
            "DAO Governor",
            await govToken.getAddress(),
            await timelock.getAddress(),
            VOTING_DELAY,
            VOTING_PERIOD,
            PROPOSAL_THRESHOLD,
            QUORUM_PERCENTAGE,
            deployer.address
        );
        await governor.waitForDeployment();

        const Treasury = await ethers.getContractFactory("Treasury");
        treasury = await Treasury.deploy();
        await treasury.waitForDeployment();

        const proposerRole = await timelock.PROPOSER_ROLE();
        const executorRole = await timelock.EXECUTOR_ROLE();

        await timelock.grantRole(proposerRole, await governor.getAddress());
        await timelock.grantRole(executorRole, ethers.ZeroAddress);
        await treasury.transferOwnership(await timelock.getAddress());

        await govToken.transfer(voter1.address, ethers.parseEther("100"));
        await govToken.transfer(voter2.address, ethers.parseEther("50"));
        await govToken.transfer(proposer.address, ethers.parseEther("1"));

        await govToken.connect(voter1).delegate(voter1.address);
        await govToken.connect(voter2).delegate(voter2.address);
        await govToken.connect(proposer).delegate(proposer.address);
        await govToken.connect(deployer).delegate(deployer.address);
    });

    describe("GOVToken", function () {
        it("should have correct metadata", async function () {
            expect(await govToken.name()).to.equal("Governance Token");
            expect(await govToken.symbol()).to.equal("GOV");
        });

        it("should track voting power", async function () {
            const balance = await govToken.balanceOf(voter1.address);
            const votes = await govToken.getVotes(voter1.address);
            expect(votes).to.equal(balance);
        });

        it("should return correct nonces", async function () {
            expect(await govToken.nonces(voter1.address)).to.equal(0);
        });
    });

    describe("Treasury", function () {
        it("should be owned by Timelock", async function () {
            expect(await treasury.owner()).to.equal(await timelock.getAddress());
        });

        it("should only allow owner (Timelock) to withdraw", async function () {
            await deployer.sendTransaction({
                to: await treasury.getAddress(),
                value: ethers.parseEther("1"),
            });

            await expect(
                treasury.connect(deployer).withdrawFunds(deployer.address, ethers.parseEther("0.1"))
            ).to.be.revertedWithCustomError(treasury, "OwnableUnauthorizedAccount");
        });

        it("should return correct balance", async function () {
            await deployer.sendTransaction({
                to: await treasury.getAddress(),
                value: ethers.parseEther("1"),
            });
            expect(await treasury.getBalance()).to.equal(ethers.parseEther("1"));
        });
    });

    describe("Governance Flow", function () {
        let proposalId;
        let targets, values, calldatas, description;

        beforeEach(async function () {
            targets = [await treasury.getAddress()];
            values = [0];
            calldatas = [treasury.interface.encodeFunctionData("withdrawFunds", [other.address, ethers.parseEther("0.1")])];
            description = "Proposal #1: Give 0.1 ETH to Other";

            await deployer.sendTransaction({
                to: await treasury.getAddress(),
                value: ethers.parseEther("1"),
            });
        });

        it("should create a proposal", async function () {
            const tx = await governor.connect(proposer).propose(targets, values, calldatas, description);
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === 'ProposalCreated');
            proposalId = event.args[0];
            expect(await governor.state(proposalId)).to.equal(0);
        });

        it("should allow voting and succeed", async function () {
            const tx = await governor.connect(proposer).propose(targets, values, calldatas, description);
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === 'ProposalCreated');
            proposalId = event.args[0];

            await time.advanceBlock(VOTING_DELAY + 1);
            await governor.connect(voter1).castVote(proposalId, 1);
            await governor.connect(voter2).castVote(proposalId, 1);
            await time.advanceBlock(VOTING_PERIOD + 1);

            expect(await governor.state(proposalId)).to.equal(4);
        });

        it("should queue and execute a proposal", async function () {
            const tx = await governor.connect(proposer).propose(targets, values, calldatas, description);
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === 'ProposalCreated');
            proposalId = event.args[0];

            await time.advanceBlock(VOTING_DELAY + 1);
            await governor.connect(voter1).castVote(proposalId, 1);
            await time.advanceBlock(VOTING_PERIOD + 1);

            const descriptionHash = ethers.id(description);
            await governor.queue(targets, values, calldatas, descriptionHash);
            await time.increase(MIN_DELAY + 1);

            const initialBalance = await ethers.provider.getBalance(other.address);
            await governor.execute(targets, values, calldatas, descriptionHash);
            const finalBalance = await ethers.provider.getBalance(other.address);

            expect(finalBalance - initialBalance).to.equal(ethers.parseEther("0.1"));
            expect(await governor.state(proposalId)).to.equal(7);
        });
    });

    describe("Off-chain Voting Simulation", function () {
        it("should allow attester to submit off-chain result", async function () {
            const targets = [await treasury.getAddress()];
            const values = [0];
            const calldatas = [treasury.interface.encodeFunctionData("withdrawFunds", [other.address, 0])];
            const description = "Off-chain Proposal";

            const tx = await governor.connect(proposer).propose(targets, values, calldatas, description);
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === 'ProposalCreated');
            const proposalId = event.args[0];

            await expect(governor.connect(deployer).submitOffchainVoteResult(proposalId, true))
                .to.emit(governor, "OffchainVoteResultSubmitted")
                .withArgs(proposalId, true);
        });
    });

    describe("Emergency Pause", function () {
        it("should allow pauser to pause and prevent proposals", async function () {
            await governor.connect(deployer).pause();

            const targets = [await treasury.getAddress()];
            const values = [0];
            const calldatas = [treasury.interface.encodeFunctionData("withdrawFunds", [other.address, 0])];
            const description = "Paused Proposal";

            await expect(
                governor.connect(proposer).propose(targets, values, calldatas, description)
            ).to.be.revertedWithCustomError(governor, "EnforcedPause");
        });

        it("should allow pauser to unpause and allow proposals again", async function () {
            await governor.connect(deployer).pause();
            await governor.connect(deployer).unpause();

            const targets = [await treasury.getAddress()];
            const values = [0];
            const calldatas = [treasury.interface.encodeFunctionData("withdrawFunds", [other.address, 0])];
            const description = "Unpaused Proposal";

            await expect(
                governor.connect(proposer).propose(targets, values, calldatas, description)
            ).to.emit(governor, "ProposalCreated");
        });

        it("should reject pause from non-pauser", async function () {
            await expect(
                governor.connect(other).pause()
            ).to.be.revertedWithCustomError(governor, "AccessControlUnauthorizedAccount");
        });
    });
});
