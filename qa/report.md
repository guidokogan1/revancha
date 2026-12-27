# Revancha gameplay QA

Bot plays as the user, 18 matches at three stadiums, plus AI-only matches and scripted scenarios.

| Metric | Value | Target | Result |
|---|---|---|---|
| goalsPerMatch | 4.1 | 2 to 6 | pass |
| shotsPerMatch | 9.9 | 8 to 24 | pass |
| onTargetRate | 0.72 | 0.35 to 0.85 | pass |
| passCompletion | 0.89 | 0.65 to 0.93 | pass |
| botPossession | 0.61 | 0.35 to 0.68 | pass |
| bunchingNearBall | 2.0 | 0 to 4 | pass |
| stuckBalls | 0.0 | 0 to 0 | pass |
| autoSwitchesPerMinute | 4.5 | 0 to 10 | pass |
| restartsPerMatch | 1.6 | 0 to 14 | pass |
| secondsToFirstShot | 12.7 | 0 to 25 | pass |
| msPerStep | 0.02 | 0 to 0.6 | pass |

## Scenarios

- pass · kickoffSpacing: 0 rivals inside 9.5 m at kickoff
- pass · tapPassReachesTeammate: 20/20 taps reached a teammate
- pass · heldShotReachesGoal: 20/20 held shots from 20 m reached the goal line or the keeper
- pass · heldKickFollowsAim: 20/20 held kicks aimed sideways in midfield went that way instead of at goal
- pass · holdInTheirHalfShoots: 20/20 holds in the rival half shot at goal even when aimed sideways
- pass · holdInOwnHalfClears: 20/20 holds in the own half sent a high clearance upfield
- pass · longHoldLiftsTheBall: 20/20 long holds sent the ball above 2 m
- pass · spaceSwitchesWhenDefending: 20/20 Space presses far from the carrier switched to a closer teammate
- pass · passButtonPasses: 20/20 PASE taps reached a teammate
- pass · passButtonSwitches: 20/20 PASE presses without the ball switched player
- pass · shotButtonTapShoots: 20/20 quick TIRO taps in the rival half shot instead of passing
- pass · idleStickMarksTheCarrier: 20/20 times the player closed on the carrier with the stick released (touch assist)
- pass · holdBeforeTheBallStillKicks: 20/20 holds started before receiving still kicked on release
- pass · mentalityChangesShape: average team depth 29.9 m defending vs 41.3 m attacking
- pass · kickHasAWindup: 20/20 passes left the foot a few frames after the press, not on it
- pass · defenderTouchGivesCorner: 20/20 balls a defender put over his own goal line gave a corner
- pass · sidelineGivesThrowIn: 20/20 balls over the sideline gave a throw-in with the ball over the thrower's head
- pass · crossesGetHeaded: 20/20 crosses to an unmarked striker were headed
- pass · slideTackleRuns: 54/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose
- pass · keeperDivesToTheCorner: 20/20 shots to a corner made the keeper dive
- pass · heldPassGoesThrough: 20/20 held passes went into the space ahead of the runner
- pass · playStopsToDecide: 20/20 plays stood still for a second while waiting for the choice
- pass · holdingTheGoalOnlyAims: 20/20 held presses on the goal kept aiming, without shooting
- pass · theBallGoesToTheChosenPoint: 20/20 rounds put five shots, low and high to both posts and one to the middle, on the chosen point
- pass · onlyADrawnStrokeShoots: 20/20 times a short stroke or one drawn backwards did not shoot, and the back button left the aim
- pass · runReachesThePoint: 20/20 runs of 38 m ended on the chosen spot with a rival alongside
- pass · tapStopsTheRun: 20/20 taps during a run stopped it to decide
- pass · oneTapPasses: 20/20 taps passed to the teammate, and a press that slid back to the carrier did nothing
- pass · dragSendsItIntoSpace: 20/20 drags sent the ball to where the finger was lifted and a teammate ran onto it
- pass · shortDragCancels: 20/20 drags brought back to the player did nothing
- pass · keeperIsFlyingWhenTheBallArrives: seconds into the dive: 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39 0.39
- pass · aRecoveryIsACounter: 20/20 recoveries went on as a counter while the team had attacked less
- pass · thereIsTimeToChooseTheSide: 20/20 rival shots from 8 to 27 m waited at least 0.8 s, and the right side still saved them
- pass · youPlaceTheHeader: 20/20 crosses stopped to draw the header, and it went in where the stroke ended
- pass · postsAreReal: 20/20 balls on the post came back and said so, and one just inside went in
- pass · keeperTipsItToTheCorner: 20/20 parried shots near the post ended as our corner
- pass · softShotsBend: 20/20 placed shots curled out and came back to the drawn spot
- pass · rivalsPlayTheirWay: {"toque":{"passes":1.1,"far":17.7,"wide":10.6,"shots":50,"beat":0},"lejos":{"passes":0,"far":22,"wide":5.1,"shots":60,"beat":0},"encara":{"passes":0.1,"far":16.2,"wide":5.6,"shots":58,"beat":9},"bandas":{"passes":0.5,"far":20.7,"wide":21.7,"shots":52,"beat":0}}
- pass · passGoesIntoSpace: 20/20 passes with room ahead were met on the run, speeds 12.4 12.1 12.4 11.6 8.4 12.4 12.1 12.4 12.4 12.4 12.4 10.7 12.4 6.5 12.4 9.7 12.4 12.4 12.4 10.5
- pass · touchBeforeChoosing: 20/20 receivers took a touch before the next choice
- pass · offersAreApart: 20/20 times the three marked mates were in different directions
- pass · passFollowsItsLine: 20/20 received by the chosen mate, degrees off the line: 0.2 1.4 0.7 0.6 3.2 0.8 1.8 3.1 3 3.2 3.1 2 2.8 2.5 0.5 0.1 0.3 0.1 0.7 0.7
- pass · runnerBeatsHisMan: 20/20 runners left the defender behind, closest 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6 2.6
- pass · goalsAreCelebrated: 19/20 scorers ended with three mates around and nobody in front, 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 2 3 3 3
- pass · aTapEndsTheParty: 20/20 taps went on to the kick-off
- pass · chosenSideDecidesTheSave: 30/30 shots were saved on the right side, and 30/30 went in on the wrong one
- pass · challengesRunToTheEnd: 6/6 challenges set up, ran without input and ended
- pass · cpuGetsHarder: bot goal difference 1.2 against the first CPU vs -6.7 against the last

## By case

| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |
|---|---|---|---|---|---|---|---|---|---|---|
| potrero | bot | 0 | 4.2 | 0-3 0-3 0-2 0-4 4-5 1-3 | 9.3 | 89 | 59 | 2.0 | 24 | 31.0 |
| potrero | ai | 0 | 4.3 | 1-4 0-3 1-4 | 10.0 | 90 | 35 | 2.1 | 23 | 29.5 |
| municipal | bot | 0 | 3.7 | 1-4 0-2 0-4 1-3 1-1 2-3 | 8.7 | 90 | 65 | 1.9 | 14 | 31.9 |
| municipal | ai | 0 | 5.3 | 3-2 1-5 1-4 | 12.3 | 95 | 44 | 2.1 | 17 | 33.1 |
| coloso | bot | 0 | 4.3 | 1-2 0-3 2-3 1-7 0-3 1-3 | 11.7 | 89 | 59 | 1.9 | 21 | 31.8 |
| coloso | ai | 0 | 6.0 | 1-3 3-4 3-4 | 11.7 | 93 | 44 | 2.1 | 26 | 31.8 |
| municipal | bot | -1 | 4.2 | 2-3 1-3 0-2 0-3 3-4 2-2 | 9.5 | 92 | 64 | 2.0 | 19 | 29.9 |
| municipal | bot | 1 | 4.2 | 0-1 2-2 0-2 2-3 2-5 3-3 | 11.0 | 90 | 55 | 2.1 | 20 | 34.0 |
