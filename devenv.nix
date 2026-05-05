{pkgs, ...}: {                                                                      
  packages = with pkgs; [                                                           
    just                                                                            
                                                                                  
    # Formatters                                                                    
    alejandra                                                                     
    google-java-format
    prettier                                                                        
    shfmt
    treefmt                                                                         
  ];                                                                              

  env = {
    # Native postgres URL (used by psql / tooling that wants libpq form)
    DATABASE_URL = "postgres://app:please@127.0.0.1:5432/app_dev";                  
                                                                                    
    # Spring Boot reads SPRING_* env vars for datasource config                     
    SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:5432/app_dev";             
    SPRING_DATASOURCE_USERNAME = "app";                                             
    SPRING_DATASOURCE_PASSWORD = "please";                                        
    SPRING_PROFILES_ACTIVE = "dev";                                                 
  };                                                                                
  
  services.postgres = {                                                             
    enable = true;                                                                

    extensions = extensions: [
      extensions.pgvector
    ];

    package = pkgs.postgresql_18;                                                   
  
    listen_addresses = "127.0.0.1";                                                 
    initialDatabases = [                                                          
      {
        name = "app_dev";
        user = "app";
        pass = "please";
      }                                                                             
      {
        name = "app_test";                                                          
        user = "app";                                                             
        pass = "please";
      }
    ];

    initialScript = ''
      ALTER USER app CREATEDB;
    '';                                                                             
  };
                                                                                    
  languages.java = {                                                              
    enable = true;
    jdk.package = pkgs.jdk21;
    gradle.enable = true;
  };

  process.manager.implementation = "process-compose";                               
  process.managers.process-compose.tui.enable = false;
                                                                                    
  processes.backend = {                                                           
    exec = "gradle bootRun";

    process-compose = {
      availability.restart = "always";
                                                                                    
      depends_on = {
        postgres.condition = "process_started";                                     
      };                                                                          

      is_tty = true;
    };
  };
}
