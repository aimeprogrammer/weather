using AngularAuthApi.Context;
using AngularAuthApi.Helper;
using AngularAuthApi.Models.DTO_s;
using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.Text.RegularExpressions;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using System.Diagnostics.Tracing;

namespace AngularAuthApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class UserController : ControllerBase
    {
        private readonly AppDbContext _authContext;
        private readonly IConfiguration _configuration;
        public UserController(AppDbContext context, IConfiguration config)
        {
            _authContext = context;
            _configuration = config;
        }
        [HttpPost("authenticate")]
        public async Task<IActionResult> Authenticate([FromBody] LoginDto userObj)
        {
            if (userObj == null)
            { 
                return BadRequest(); 
            }
            var user = await _authContext.Users.FirstOrDefaultAsync(x => x.Username == userObj.Username);
           
            if (user == null)
            {
                return NotFound(new { Message = "User Not Found!" }); 
            }
            user.Token = CreateToken(user);
            
            return Ok(new {
                Token=user.Token,
                user.Role,
            Message = "Login Success! " });
                }
        [HttpPost("register")]
        public async Task<IActionResult> RegisterUser([FromBody] User userObj)
        {
            if (userObj == null)
            {
                return BadRequest();
            }
            if (await checkEmailExistAsync(userObj.Email))
                return BadRequest(new { Message = "Email Already Exist" });

            //check username
            if (await checkUsernameExistAsync(userObj.Username))
                return BadRequest(new { Message = "Username Already Exist" });

            var passMessage = CheckPasswordStrength(userObj.Password);
            if (!string.IsNullOrEmpty(passMessage))
                return BadRequest(new { Message = passMessage.ToString() });
        
                if(userObj.Role==null)
            {
                userObj.Role = "User";
            }
            
            userObj.Password =PasswordHasher.HashPassword(userObj.Password);
            await _authContext.Users.AddAsync(userObj);
            await _authContext.SaveChangesAsync();
            return Ok(new
            {
                Message = "User Registered"
            });
        }
        private Task<bool> checkEmailExistAsync(string email)
          => _authContext.Users.AnyAsync(x => x.Email == email);

        private Task<bool> checkUsernameExistAsync(string username)
            => _authContext.Users.AnyAsync(x => x.Email == username);

        private string CreateToken(User user)
        {
            var jwtTokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.ASCII.GetBytes(_configuration.GetSection("AppSettings:SecretKey").Value);
            var identity = new ClaimsIdentity(new Claim[]
                {
                    new Claim(ClaimTypes.Role, user.Role),
                    new Claim(ClaimTypes.Email,user.Email),
                    new Claim(ClaimTypes.Name, $"{user.Username}")
                });
            var credentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = identity,
                Expires = DateTime.Now.AddDays(1),
                SigningCredentials = credentials
            };

            var token = jwtTokenHandler.CreateToken(tokenDescriptor);
            return jwtTokenHandler.WriteToken(token);
        }
        private string CheckPasswordStrength(string pass)
        {
            StringBuilder sb = new StringBuilder();
            if (pass.Length < 9)
                sb.Append("Minimum password length should be 8" + Environment.NewLine);
            if (!(Regex.IsMatch(pass, "[a-z]") && Regex.IsMatch(pass, "[A-Z]") && Regex.IsMatch(pass, "[0-9]")))
                sb.Append("Password should be AlphaNumeric" + Environment.NewLine);
            if (!Regex.IsMatch(pass, "[<,>,@,!,#,$,%,^,&,*,(,),_,+,\\[,\\],{,},?,:,;,|,',\\,.,/,~,`,-,=]"))
                sb.Append("Password should contain special charcter" + Environment.NewLine);
            return sb.ToString();
        }
        
        [HttpGet("Users")]
        public async Task<ActionResult<User>> GetAllUsers()
        {
            
            return Ok(await _authContext.Users.ToListAsync());
        }


        [HttpPost("Weather")]
      
        public async Task<IActionResult> Post([FromBody] WeatherData data)
        {
            var city = data.City;

            // Retrieve the existing weather data from the database
            var weatherData = await _authContext.WeatherData
                .Where(w => w.City == city)
                .FirstOrDefaultAsync();

            if (weatherData != null)
            {
                // Increment the retrieval count
                weatherData.RetrievalCount++;

                // Update the database
                _authContext.WeatherData.Update(weatherData);
                await _authContext.SaveChangesAsync();
            }
            else
            {
                // If no existing data is found, create a new row
                weatherData = new WeatherData { City = city, RetrievalCount = 1 };
                _authContext.WeatherData.Add(weatherData);
                await _authContext.SaveChangesAsync();
            }

            return Ok();
        }

        
        [HttpGet("WeatherLog")]
        public async Task<ActionResult<User>> GetStats()
        {

            return Ok(await _authContext.WeatherData.ToListAsync());
        }



        //[HttpPost("Dontuse")]
        //public IActionResult UpdateUserRole([FromBody] string username)
        //{
        //    var user = _authContext.Users.SingleOrDefault(u => u.Username == username);
        //    if (user == null) return NotFound();

        //    // Toggle the role
        //    var newRole = user.Role == "User" ? "None" : "User";
        //    user.Role = newRole;

        //    // Update the user entity and save changes
        //    _authContext.Users.Update(user);
        //    _authContext.SaveChanges();

        //    return Ok(
        //        new {Message = "The Role is Toggled"});
        //}

        [HttpPost("ToggleRole")]
        public IActionResult UpdateUserRole([FromBody] UserRoleToggleDto roleToggleDto)
        {
            // Find the user by username
            var user = _authContext.Users.SingleOrDefault(u => u.Username == roleToggleDto.Username);
            if (user == null)
            {
                return NotFound(new { Message = "User not found" });
            }

            // Toggle the role
            var newRole = user.Role == "User" ? "None" : "User";
            user.Role = newRole;

            // Update the user entity and save changes
            _authContext.Users.Update(user);
            _authContext.SaveChanges();

            // Return success response
            return Ok(new
            {
                Message = $"The role has been toggled to {newRole}",
                
            });
        }
    }
}
